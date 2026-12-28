import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import { cancelOpenVisitPayment } from './cancel-open-visit-payment';

const BATCH = 100;

/**
 * The payment-expiry job's body (visits.md §7.2; runs whatever the flag): each
 * `pending_payment` booking past `paymentExpiresAt`, locked and checked again, becomes
 * `expired` with its seats freed and its open attempt cancelled (a capture arriving later
 * is refunded whole by the webhook). Returns how many it expired.
 */
@Injectable()
export class ExpireVisitPaymentsUseCase {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<
      VisitBookingRepository,
      'pendingExpired' | 'lockForWrite' | 'releaseSeats' | 'update'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'listOfVisitBooking' | 'lockForWrite' | 'move'
    >,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<number> {
    const now = this.clock.now();
    let expired = 0;
    for (const id of await this.bookings.pendingExpired(now, BATCH)) {
      const done = await this.transactions.run(async () => {
        const booking = await this.bookings.lockForWrite(id);
        if (
          booking?.status !== 'pending_payment' ||
          booking.paymentExpiresAt === null ||
          booking.paymentExpiresAt > now
        )
          return false;
        await cancelOpenVisitPayment(this.payments, booking.id);
        await this.bookings.releaseSeats(
          booking.vendorId,
          booking.date,
          booking.startMinute,
          booking.visitors,
        );
        await this.bookings.update(booking.id, {
          status: 'expired',
          paymentExpiresAt: null,
          refundHalalas: 0,
        });
        return true;
      });
      if (done) expired += 1;
    }
    return expired;
  }
}
