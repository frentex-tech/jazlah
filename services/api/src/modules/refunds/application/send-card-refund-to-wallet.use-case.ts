import { SyncRefundPendingUseCase } from '@modules/orders';
import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { LockOrderUseCase } from '@modules/orders';
import { RecordWalletMovementUseCase } from '@modules/wallet';
import { isRefundOverdue } from '../domain/is-refund-overdue';
import { REFUND_AUDIT } from '../domain/refund-audit-actions.constants';
import type { RefundOrderResult } from '../domain/refund-order-result.type';
import { REFUND_WALLET_REFERENCE } from '../domain/refund-wallet-reference.constants';
import {
  REFUND_REPOSITORY,
  type RefundRepository,
} from '../domain/ports/refund.repository.port';
import { ReadRefundableUseCase } from './read-refundable.use-case';
import { writeRefundSucceeded } from './write-refund-succeeded';

/**
 * An admin's way out of a card refund the provider will not make: a `failed` one, or one
 * still pending a day after it was made (`isRefundOverdue`). Under the order's lock it
 * marks the card refund failed and refunds the same amount to the customer's wallet as a
 * new `succeeded` refund, told to finance, audited (`refunds.card_refund.to_wallet`).
 * Once per card refund: a repeat answers the first result. NOT_FOUND for an unknown
 * refund; REFUND_NOT_REDIRECTABLE (`details.status`) for any other refund.
 *
 * shortcut: a pending refund's provider call already in flight at that moment could still
 * land, refunding twice; it is offered only after a day of refusals. Ask the provider
 * first if that ever happens.
 */
@Injectable()
export class SendCardRefundToWalletUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(LockOrderUseCase)
    private readonly lockOrder: Pick<LockOrderUseCase, 'execute'>,
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<
      RefundRepository,
      'find' | 'create' | 'markFailed'
    >,
    @Inject(RecordWalletMovementUseCase)
    private readonly wallet: Pick<RecordWalletMovementUseCase, 'execute'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(OutboxWriter) private readonly outbox: Pick<OutboxWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(SyncRefundPendingUseCase)
    private readonly refundPending: Pick<SyncRefundPendingUseCase, 'execute'>,
    @Inject(ReadRefundableUseCase)
    private readonly readRefundable: Pick<ReadRefundableUseCase, 'execute'>,
  ) {}

  execute(refundId: string, actorId: string): Promise<RefundOrderResult> {
    return this.transactions.run(() =>
      this.idempotency.runOnce('card-refund-to-wallet', refundId, () =>
        this.redirect(refundId, actorId),
      ),
    );
  }

  private async redirect(
    refundId: string,
    actorId: string,
  ): Promise<RefundOrderResult> {
    const found = await this.refunds.find(refundId);
    if (found === null) throw new AppError(ErrorCode.NOT_FOUND);
    const order = await this.lockOrder.execute(found.orderId);
    // Read again under the lock: the card-refunds job may have moved it meanwhile.
    const refund = await this.refunds.find(refundId);
    if (
      refund === null ||
      refund.destination !== 'original' ||
      !(
        refund.status === 'failed' || isRefundOverdue(refund, this.clock.now())
      ) ||
      (refund.status === 'pending' &&
        !(await this.refunds.markFailed(refundId)))
    ) {
      throw new AppError(ErrorCode.REFUND_NOT_REDIRECTABLE, {
        details: { status: refund?.status ?? found.status },
      });
    }
    const refundable = await this.readRefundable.execute(order);
    if (refund.amount.isGreaterThan(refundable.total)) {
      throw new AppError(ErrorCode.REFUND_EXCEEDS_PAID, {
        details: { refundableHalalas: refundable.total.halalas },
      });
    }
    const toWallet = await this.refunds.create({
      orderId: refund.orderId,
      userId: refund.userId,
      amount: refund.amount,
      destination: 'wallet',
      status: 'succeeded',
      paymentId: null,
      reason: refund.reason,
      actorId,
    });
    await this.wallet.execute({
      userId: refund.userId,
      kind: 'order_refund',
      amount: refund.amount,
      referenceType: REFUND_WALLET_REFERENCE,
      referenceId: toWallet.id,
      orderId: refund.orderId,
      actorId,
      note: refund.reason,
    });
    await writeRefundSucceeded(this.outbox, toWallet);
    await this.audit.write({
      actorId,
      ...REFUND_AUDIT.cardRefundToWallet,
      entityId: refund.orderId,
      metadata: {
        refundId: refund.id,
        walletRefundId: toWallet.id,
        amountHalalas: refund.amount.halalas,
      },
    });
    await this.refundPending.execute(refund.orderId);
    return {
      refundId: toWallet.id,
      status: toWallet.status,
      amountHalalas: toWallet.amount.halalas,
      destination: toWallet.destination,
    };
  }
}
