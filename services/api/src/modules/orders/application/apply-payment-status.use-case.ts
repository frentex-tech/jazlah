import { EventPublisher } from '@infra/event-bus/event-publisher';
import { RefundCompletedEvent } from '@modules/payments';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { Money } from '@common/money/money';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  PaymentProviderService,
  type ProviderStatus,
} from '@integrations/payments';
import {
  OCCASION_PAYMENT_STATUS,
  OCCASION_REQUEST_LOCK,
  PAYMENT_REPOSITORY,
  type OccasionPaymentStatus,
  type OccasionRequestLock,
  type PaymentAttempt,
  type PaymentEventRecord,
  type PaymentRepository,
} from '@modules/payments';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import { isOrderCovered } from '../domain/is-order-covered';
import { walletHeldOf } from '../domain/wallet-held-of';
import { ExpireOrderUseCase } from './expire-order.use-case';
import { RestoreOrderWalletPartUseCase } from './restore-order-wallet-part.use-case';
import { ReadCardPaidUseCase } from './read-card-paid.use-case';
import { SyncRefundPendingUseCase } from './sync-refund-pending.use-case';
import { TransitionOrderUseCase } from './transition-order.use-case';

@Injectable()
export class ApplyPaymentStatusUseCase {
  private readonly logger = new Logger(ApplyPaymentStatusUseCase.name);

  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'lockForWrite'>,
    @Inject(PAYMENT_REPOSITORY) private readonly payments: PaymentRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly transactions: TransactionRunner,
    private readonly idempotency: IdempotencyRunner,
    private readonly transition: TransitionOrderUseCase,
    private readonly expiry: ExpireOrderUseCase,
    private readonly audit: AuditLogWriter,
    private readonly providers: PaymentProviderService,
    private readonly outbox: OutboxWriter,
    private readonly events: EventPublisher,
    private readonly restoreWallet: RestoreOrderWalletPartUseCase,
    @Optional()
    @Inject(SyncRefundPendingUseCase)
    private readonly refundPending?: Pick<SyncRefundPendingUseCase, 'execute'>,
    // Provided by occasions (global); absent where it is not loaded.
    @Optional()
    @Inject(OCCASION_PAYMENT_STATUS)
    private readonly occasions?: OccasionPaymentStatus,
    @Optional()
    @Inject(ReadCardPaidUseCase)
    private readonly cardPaid?: Pick<ReadCardPaidUseCase, 'execute'>,
    @Optional()
    @Inject(OCCASION_REQUEST_LOCK)
    private readonly occasionLock?: OccasionRequestLock,
  ) {}

  /** Applies verified status, then resumes any pending late refund after commit. */
  async execute(
    attempt: PaymentAttempt,
    status: ProviderStatus,
    event?: PaymentEventRecord,
  ): Promise<void> {
    let newlyCaptured = false;
    const lateCaptured = await this.transactions.run(() => {
      newlyCaptured = false;
      const work = async () => {
        const result = await this.apply(attempt, status, event);
        newlyCaptured = result.newlyCaptured;
        return result.lateCaptured;
      };
      return event === undefined
        ? work()
        : this.idempotency.runOnce(
            'payment-webhook',
            `${event.provider}:${event.eventId}`,
            work,
          );
    });
    if (lateCaptured) {
      if (newlyCaptured) {
        this.logger.error(
          { orderId: attempt.orderId, paymentId: attempt.id },
          'Late payment capture',
        );
      }
      await this.completeLateRefund(attempt, status.providerRef);
    }
  }

  private async apply(
    attempt: PaymentAttempt,
    status: ProviderStatus,
    event?: PaymentEventRecord,
  ) {
    // Not an order's payment (a Sahm Al-Khair contribution's): nothing here to apply it to.
    if (attempt.orderId === null) throw new AppError(ErrorCode.NOT_FOUND);
    let order = await this.orders.lockForWrite(attempt.orderId);
    if (order === null) throw new AppError(ErrorCode.NOT_FOUND);
    // Order, then its occasion request, then the payment: the lock order of every occasion write.
    if (order.orderType === 'occasion')
      await this.occasionLock?.lockOf(order.id);
    let payment = await this.payments.lockForWrite(attempt.id);
    if (
      payment === null ||
      payment.orderId !== order.id ||
      payment.provider !== attempt.provider
    ) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    if (
      !status.amount.equals(payment.amount) ||
      (payment.providerRef !== null &&
        status.providerRef !== payment.providerRef)
    ) {
      this.logger.warn(
        { orderId: order.id, paymentId: payment.id },
        'Payment status disagrees with attempt',
      );
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
    }
    if (event !== undefined) await this.payments.recordEvent(event);
    if (
      status.status === 'captured' &&
      payment.status !== 'captured' &&
      payment.status !== 'refunded'
    ) {
      if (
        order.status === 'pending_payment' &&
        order.expiresAt !== null &&
        order.expiresAt < this.clock.now()
      ) {
        order = (await this.expiry.execute(order.id)) ?? order;
        payment = (await this.payments.lockForWrite(payment.id)) ?? payment;
      }
      // A balance is normal only while the order still lacks it (contract §6.1): once the
      // order is covered (another balance captured, or the balance chosen in cash) it is late.
      const lateBalance =
        payment.occasionPart === 'balance' &&
        order.status !== 'pending_payment' &&
        isOrderCovered(
          order,
          (await this.cardPaid?.execute(order.id)) ?? Money.zero(),
        );
      // A cancelled attempt (a retry replaced it) captured after all is late: always for an
      // occasion (contract §6.1); for an ordinary order only when it charges another amount
      // than the card owes now (the retry added a wallet part), else it still pays the order.
      const lateAttempt =
        payment.status === 'cancelled' &&
        (payment.occasionPart !== undefined ||
          (order.status === 'pending_payment' &&
            !payment.amount.equals(order.total.subtract(walletHeldOf(order)))));
      await this.payments.move(payment, 'captured');
      if (order.status === 'pending_payment' && !lateAttempt) {
        await this.transition.execute(order.id, 'confirmed', {
          type: 'system',
          id: null,
        });
      } else if (
        // An occasion's balance after its deposit confirmed the order is a normal capture
        // and the order does not move (contract §6.1) while the order is not yet covered;
        // anything else is late.
        lateAttempt ||
        payment.occasionPart !== 'balance' ||
        order.status === 'cancelled' ||
        lateBalance
      ) {
        await this.payments.startRefund(payment);
        await this.audit.write({
          actorId: null,
          action: 'payments.payment.late_captured',
          entity: 'payment',
          entityId: payment.id,
          metadata: { orderId: order.id },
        });
        // Captured late on a cancelled order: held until the provider refunds it.
        await this.refundPending?.execute(order.id);
        return { lateCaptured: true, newlyCaptured: true };
      }
      if (payment.occasionPart !== undefined) {
        await this.occasions?.captured({ ...payment, status: 'captured' });
      }
    } else if (status.status === 'failed' && payment.status === 'initiated') {
      await this.payments.move(payment, 'failed');
      // The wallet part comes back at once; the next attempt charges the whole total.
      await this.restoreWallet.execute(order.id);
    } else if (
      status.status === 'cancelled' &&
      payment.status === 'initiated'
    ) {
      await this.payments.move(payment, 'cancelled');
      await this.restoreWallet.execute(order.id);
    }
    return {
      lateCaptured: await this.payments.hasPendingRefund(payment.id),
      newlyCaptured: false,
    };
  }

  /** Completes a pending late-capture refund for an order payment outside any DB transaction. */
  async completeLateRefund(
    attempt: PaymentAttempt,
    providerRef: string,
  ): Promise<void> {
    if (!(await this.payments.hasPendingRefund(attempt.id))) return;
    const result = await this.providers
      .forProvider(attempt.provider)
      .refund(attempt.id, providerRef, attempt.amount);
    if (result.status !== 'refunded')
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
    await this.transactions.run(async () => {
      const order =
        attempt.orderId === null
          ? null
          : await this.orders.lockForWrite(attempt.orderId);
      const payment = await this.payments.lockForWrite(attempt.id);
      if (payment?.status !== 'captured') return;
      await this.payments.completeRefund(payment.id, result.providerRef);
      await this.payments.move(payment, 'refunded');
      if (order !== null) await this.refundPending?.execute(order.id);
      if (order !== null)
        this.events.publish(
          RefundCompletedEvent,
          new RefundCompletedEvent(payment.id, order.id, order.userId),
        );
      if (order !== null)
        await this.outbox.write(
          `refund:${payment.id}`,
          'notifications.transactional',
          {
            userId: order.userId,
            orderId: order.id,
            kind: 'refund_completed',
          },
        );
    });
  }
}
