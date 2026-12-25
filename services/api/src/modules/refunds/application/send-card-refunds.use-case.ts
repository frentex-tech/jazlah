import { LockOrderUseCase, SyncRefundPendingUseCase } from '@modules/orders';
import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { Money } from '@common/money/money';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PaymentProviderService } from '@integrations/payments';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import { REFUND_AUDIT } from '../domain/refund-audit-actions.constants';
import type { RefundRecord } from '../domain/refund-record.type';
import {
  REFUND_REPOSITORY,
  type RefundRepository,
} from '../domain/ports/refund.repository.port';

import { writeRefundSucceeded } from './write-refund-succeeded';
/**
 * Sends card refunds still pending to the provider that took the payment, oldest first,
 * up to `limit` (the card-refunds job, every minute). A payment can take several partial
 * refunds (QA H-7), sent one at a time: one waits while an earlier refund on its payment
 * is pending. Safe to repeat: the provider skips a refund once the payment holds the
 * earlier succeeded ones plus this amount refunded, and a refund moves to succeeded once,
 * with one `refund_completed` notification. One the provider refuses for good (PAYMENT_NOT_REFUNDABLE, or its payment
 * is gone) becomes `failed` at once, audited (`refunds.card_refund.failed`), and is not
 * retried. Any other failure stays pending for the next pass and is audited once
 * (`refunds.card_refund.refused`, with the error code); admins see it `overdue` in the
 * order's refunds after a day. The pass goes on with the others and then fails with
 * every retryable error, so the job shows them. Admins send a failed or overdue one to
 * the wallet instead (`SendCardRefundToWalletUseCase`).
 *
 * Each succeeded refund also writes one payment ledger `refund` entry keyed by its
 * `order_refunds` id (`recordOrderRefundLedger`, #752), so several partials on one payment
 * each get theirs. shortcut: the payment stays `captured`; `order_refunds` stays the record
 * money is read from (the ledger has these rows only from #752's deploy: DECISIONS.md).
 */
@Injectable()
export class SendCardRefundsUseCase {
  constructor(
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<
      RefundRepository,
      'pendingCard' | 'listOf' | 'markSucceeded' | 'markFailed'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'find' | 'recordOrderRefundLedger'
    >,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'forProvider'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(OutboxWriter) private readonly outbox: Pick<OutboxWriter, 'write'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(SyncRefundPendingUseCase)
    private readonly refundPending: Pick<SyncRefundPendingUseCase, 'execute'>,
    @Inject(LockOrderUseCase)
    private readonly lockOrder: Pick<LockOrderUseCase, 'execute'>,
  ) {}

  async execute(limit: number, signal?: AbortSignal): Promise<number> {
    const { sent, failures } = await this.runPass(limit, signal);
    if (failures.length > 0) {
      throw new AggregateError(failures, 'Card refunds not sent');
    }
    return sent;
  }

  /** Runs one pass without throwing on partial failures, returning `{ sent, failed }` (#748). */
  async executeWithSummary(
    limit: number,
    signal?: AbortSignal,
  ): Promise<{ sent: number; failed: number }> {
    const { sent, failed } = await this.runPass(limit, signal);
    return { sent, failed };
  }

  private async runPass(
    limit: number,
    signal?: AbortSignal,
  ): Promise<{ sent: number; failed: number; failures: unknown[] }> {
    const pending = await this.refunds.pendingCard(limit);
    const failures: unknown[] = [];
    let sent = 0;
    let failed = 0;
    for (const refund of pending) {
      if (signal?.aborted === true) break;
      try {
        await this.send(refund);
        sent += 1;
      } catch (error) {
        failed += 1;
        const permanent =
          error instanceof AppError &&
          (error.code === ErrorCode.PAYMENT_NOT_REFUNDABLE ||
            error.code === ErrorCode.NOT_FOUND);
        if (!permanent) failures.push(error);
        await (
          permanent
            ? this.recordFailure(refund, error)
            : this.recordRefusal(refund, error)
        ).catch((auditError: unknown) => failures.push(auditError));
      }
    }
    return { sent, failed, failures };
  }

  private recordFailure(refund: RefundRecord, error: AppError): Promise<void> {
    return this.transactions.run(async () => {
      // The order first, as every money move locks it (no deadlock with «to wallet»).
      await this.lockOrder.execute(refund.orderId);
      if (!(await this.refunds.markFailed(refund.id))) return;
      // A failed card refund is refundable again.
      await this.refundPending.execute(refund.orderId);
      await this.audit.write({
        actorId: null,
        ...REFUND_AUDIT.cardRefundFailed,
        entityId: refund.orderId,
        metadata: {
          refundId: refund.id,
          amountHalalas: refund.amount.halalas,
          code: error.code,
        },
      });
    });
  }

  private recordRefusal(
    refund: RefundRecord,
    error: unknown,
  ): Promise<boolean> {
    return this.transactions.run(() =>
      this.idempotency.runOnce('card-refund-refused', refund.id, async () => {
        await this.audit.write({
          actorId: null,
          ...REFUND_AUDIT.cardRefundRefused,
          entityId: refund.orderId,
          metadata: {
            refundId: refund.id,
            amountHalalas: refund.amount.halalas,
            code: error instanceof AppError ? error.code : 'UNKNOWN',
          },
        });
        return true;
      }),
    );
  }

  private async send(refund: RefundRecord): Promise<void> {
    const payment =
      refund.paymentId === null
        ? null
        : await this.payments.find(refund.paymentId);
    if (payment?.providerRef == null) throw new AppError(ErrorCode.NOT_FOUND);
    const others = (await this.refunds.listOf(refund.orderId)).filter(
      (other) =>
        other.id !== refund.id &&
        other.paymentId === refund.paymentId &&
        other.destination === 'original',
    );
    // One at a time per payment, oldest first: the provider's cumulative total tells a
    // repeat apart only once the earlier one is settled.
    if (
      others.some(
        (other) => other.status === 'pending' && isBefore(other, refund),
      )
    ) {
      return;
    }
    // Every other refund that succeeded, whatever its order: `createdAt` is when its
    // transaction began, not when it committed.
    const refundedBefore = Money.sum(
      others
        .filter((other) => other.status === 'succeeded')
        .map((other) => other.amount),
    );
    const result = await this.providers
      .forProvider(payment.provider)
      .refund(payment.id, payment.providerRef, refund.amount, refundedBefore);
    // Still with the provider: the next pass asks again.
    if (result.status !== 'refunded') return;
    await this.transactions.run(async () => {
      if (!(await this.refunds.markSucceeded(refund.id))) return;
      await this.payments.recordOrderRefundLedger(
        payment.id,
        refund.id,
        refund.amount,
      );
      await this.outbox.write(
        `order-refund:${refund.id}`,
        'notifications.transactional',
        {
          userId: refund.userId,
          orderId: refund.orderId,
          kind: 'refund_completed',
        },
      );
      await writeRefundSucceeded(this.outbox, refund);
    });
  }
}

function isBefore(a: RefundRecord, b: RefundRecord): boolean {
  const at = a.createdAt.getTime() - b.createdAt.getTime();
  return at < 0 || (at === 0 && a.id < b.id);
}
