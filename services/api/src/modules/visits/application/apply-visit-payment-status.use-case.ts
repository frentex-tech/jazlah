import { Inject, Injectable, Logger } from '@nestjs/common';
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
  PAYMENT_REPOSITORY,
  type PaymentAttempt,
  type PaymentEventRecord,
  type PaymentRepository,
  type VisitPaymentStatus,
} from '@modules/payments';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import {
  VISIT_REFUND_REQUESTS,
  type VisitRefundRequests,
} from '../domain/ports/visit-refund-requests.port';
import { VisitBookingBooker } from './visit-booking-booker';
import { VisitRefundCompleter } from './visit-refund-completer';

/**
 * Applies a verified provider status to a visit fee's attempt (the payments webhook,
 * keyed by its event, or a check from `pay`), locking the booking then the payment, as
 * charity applies its own (visits.md §4.1):
 * - **captured** while the booking is `pending_payment` (its seats still held): the
 *   booking is `booked`, paid with the attempt's method.
 * - **captured** after `expired`, a cancel, or once another attempt paid it: the whole
 *   capture is refunded (the late-capture path): a `refunds` row and a
 *   `payments.visit-refund` message in the transaction, the provider asked once after
 *   the commit, the message retrying until it goes through. An expired or cancelled
 *   booking shows that refund (`refundHalalas`, `refundStatus`).
 * - **failed / cancelled**: the open attempt moves; the booking keeps its hold until it
 *   expires, so the customer can pay again.
 * A capture whose amount or reference disagrees is refused (SERVICE_UNAVAILABLE).
 */
@Injectable()
export class ApplyVisitPaymentStatusUseCase implements VisitPaymentStatus {
  private readonly logger = new Logger(ApplyVisitPaymentStatusUseCase.name);

  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<
      VisitBookingRepository,
      'lockForWrite' | 'update'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      | 'lockForWrite'
      | 'move'
      | 'recordEvent'
      | 'startRefund'
      | 'hasPendingRefund'
    >,
    @Inject(VISIT_REFUND_REQUESTS)
    private readonly refunds: Pick<VisitRefundRequests, 'request'>,
    @Inject(VisitBookingBooker)
    private readonly booker: Pick<VisitBookingBooker, 'book'>,
    @Inject(VisitRefundCompleter)
    private readonly completer: Pick<VisitRefundCompleter, 'complete'>,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'forProvider'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    attempt: PaymentAttempt,
    status: ProviderStatus,
    event?: PaymentEventRecord,
  ): Promise<void> {
    const refund = await this.transactions.run(() => {
      const work = () => this.apply(attempt, status, event);
      return event === undefined
        ? work()
        : this.idempotency.runOnce(
            'payment-webhook',
            `${event.provider}:${event.eventId}`,
            work,
          );
    });
    if (refund) await this.refundNow(attempt, status.providerRef);
  }

  /** Whether a refund of the attempt is pending. */
  private async apply(
    attempt: PaymentAttempt,
    status: ProviderStatus,
    event?: PaymentEventRecord,
  ): Promise<boolean> {
    const bookingId = attempt.visitBookingId;
    if (bookingId === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    const booking = await this.bookings.lockForWrite(bookingId);
    const payment = await this.payments.lockForWrite(attempt.id);
    if (
      booking === null ||
      payment === null ||
      payment.visitBookingId !== bookingId ||
      payment.provider !== attempt.provider
    )
      throw new AppError(ErrorCode.NOT_FOUND);
    if (
      !status.amount.equals(payment.amount) ||
      (payment.providerRef !== null &&
        status.providerRef !== payment.providerRef)
    ) {
      this.logger.warn(
        { bookingId, paymentId: payment.id },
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
      await this.payments.move(payment, 'captured');
      if (booking.status === 'pending_payment') {
        await this.booker.book(booking, payment.method, this.clock.now());
        return false;
      }
      await this.payments.startRefund(payment);
      await this.refunds.request(payment.id, booking.id);
      if (
        (booking.status === 'expired' || booking.status === 'cancelled') &&
        booking.refundStatus === null
      )
        await this.bookings.update(booking.id, {
          refundHalalas: payment.amount.halalas,
          refundStatus: 'pending',
        });
      await this.audit.write({
        actorId: null,
        action: 'payments.payment.late_captured',
        entity: 'payment',
        entityId: payment.id,
        metadata: { visitBookingId: booking.id },
      });
      this.logger.error(
        { bookingId, paymentId: payment.id },
        'Late visit payment capture',
      );
      return true;
    }
    if (
      (status.status === 'failed' || status.status === 'cancelled') &&
      payment.status === 'initiated'
    )
      await this.payments.move(payment, status.status);
    return this.payments.hasPendingRefund(payment.id);
  }

  /** One try now; the `payments.visit-refund` message retries what fails. */
  private async refundNow(
    attempt: PaymentAttempt,
    providerRef: string,
  ): Promise<void> {
    try {
      const result = await this.providers
        .forProvider(attempt.provider)
        .refund(attempt.id, providerRef, attempt.amount);
      if (result.status === 'refunded')
        await this.completer.complete(attempt.id, result.providerRef);
    } catch (error) {
      this.logger.warn(
        { err: error, paymentId: attempt.id },
        'Visit late-capture refund deferred to the retry',
      );
    }
  }
}
