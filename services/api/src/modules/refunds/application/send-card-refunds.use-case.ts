import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PaymentProviderService } from '@integrations/payments';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import type { RefundRecord } from '../domain/refund-record.type';
import {
  REFUND_REPOSITORY,
  type RefundRepository,
} from '../domain/ports/refund.repository.port';

/**
 * Sends card refunds still pending to the provider that took the payment, oldest first,
 * up to `limit` (the card-refunds job, every minute). Safe to repeat: the provider
 * refunds a payment only while less than the amount was refunded on it (one card refund
 * per payment), and a refund moves to succeeded once, with one `refund_completed`
 * notification. One that fails stays pending for the next pass; the pass goes on with
 * the others and then fails with every error, so the job shows them.
 *
 * shortcut: nothing marks a refund `failed` yet: one the provider keeps refusing stays
 * pending and fails the job each pass; add an admin action when operations need one.
 * shortcut: the payment stays `captured` and the payment ledger gets no refund entry (it
 * holds one full refund per payment); `order_refunds` is the record until finance does.
 */
@Injectable()
export class SendCardRefundsUseCase {
  constructor(
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<
      RefundRepository,
      'pendingCard' | 'markSucceeded'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<PaymentRepository, 'find'>,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'forProvider'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(OutboxWriter) private readonly outbox: Pick<OutboxWriter, 'write'>,
  ) {}

  async execute(limit: number, signal?: AbortSignal): Promise<number> {
    const pending = await this.refunds.pendingCard(limit);
    const failures: unknown[] = [];
    for (const refund of pending) {
      if (signal?.aborted === true) break;
      try {
        await this.send(refund);
      } catch (error) {
        failures.push(error);
      }
    }
    if (failures.length > 0) {
      throw new AggregateError(failures, 'Card refunds not sent');
    }
    return pending.length;
  }

  private async send(refund: RefundRecord): Promise<void> {
    const payment =
      refund.paymentId === null
        ? null
        : await this.payments.find(refund.paymentId);
    if (payment?.providerRef == null) throw new AppError(ErrorCode.NOT_FOUND);
    const result = await this.providers
      .forProvider(payment.provider)
      .refund(payment.id, payment.providerRef, refund.amount);
    // Still with the provider: the next pass asks again.
    if (result.status !== 'refunded') return;
    await this.transactions.run(async () => {
      if (!(await this.refunds.markSucceeded(refund.id))) return;
      await this.outbox.write(
        `order-refund:${refund.id}`,
        'notifications.transactional',
        {
          userId: refund.userId,
          orderId: refund.orderId,
          kind: 'refund_completed',
        },
      );
    });
  }
}
