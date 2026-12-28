import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';

/**
 * Records a visit fee refund the provider made (visits.md §4.2), in one transaction under
 * the booking's then the payment's lock: the `refunds` row `refunded`, the payment
 * `refunded` with its one ledger `refund` entry (no order refund), and the booking's
 * `refundStatus` `pending` → `refunded`. A repeat changes nothing.
 */
@Injectable()
export class VisitRefundCompleter {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'find' | 'lockForWrite' | 'completeRefund' | 'move'
    >,
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<
      VisitBookingRepository,
      'lockForWrite' | 'update'
    >,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
  ) {}

  async complete(paymentId: string, providerRef: string): Promise<void> {
    const known = await this.payments.find(paymentId);
    const bookingId = known?.visitBookingId;
    if (bookingId === undefined) return;
    await this.transactions.run(async () => {
      const booking = await this.bookings.lockForWrite(bookingId);
      const payment = await this.payments.lockForWrite(paymentId);
      if (payment?.status !== 'captured') return;
      await this.payments.completeRefund(payment.id, providerRef);
      await this.payments.move(payment, 'refunded');
      if (booking?.refundStatus === 'pending')
        await this.bookings.update(booking.id, { refundStatus: 'refunded' });
    });
  }
}
