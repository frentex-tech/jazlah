import { Inject, Injectable } from '@nestjs/common';
import { EventPublisher } from '@infra/event-bus/event-publisher';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import { VisitBookingCancelledEvent } from '../domain/events/visit-booking-cancelled.event';
import {
  VISIT_BOOKING_NOTICES,
  type VisitBookingNotices,
} from '../domain/ports/visit-booking-notices.port';
import {
  VISIT_BOOKING_PARTIES,
  type VisitBookingParties,
} from '../domain/ports/visit-booking-parties.port';
import {
  VISIT_BOOKING_WALLET,
  type VisitBookingWallet,
} from '../domain/ports/visit-booking-wallet.port';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import {
  VISIT_REFUND_REQUESTS,
  type VisitRefundRequests,
} from '../domain/ports/visit-refund-requests.port';
import {
  VISIT_EARNINGS,
  type VisitEarnings,
} from '../domain/ports/visit-earnings.port';
import { paidFeeOf, visitFeeEarning } from '../domain/visit-earnings-of';
import { visitBookingCancelRefund } from '../domain/visit-booking-cancel-refund';
import type { VisitBooking } from '../domain/visit-booking.type';
import { cancelOpenVisitPayment } from './cancel-open-visit-payment';

/**
 * Cancels a locked `pending_payment` or `booked` booking in the caller's transaction
 * (visits.md §2, §4.2): the seats are freed at once; a pending attempt is cancelled (a
 * capture arriving later is refunded whole by the webhook); a booked one owes the refund
 * §4.2 gives: back to the wallet at once (`visit_refund`), or to the card through the
 * payment's one `refunds` row and a `payments.visit-refund` outbox message. A `booked`
 * cancel publishes `VisitBookingCancelledEvent`; a vendor's also notifies the customer;
 * a customer's that refunds nothing earns the vendor the paid fee (E1).
 */
@Injectable()
export class VisitBookingCanceller {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<
      VisitBookingRepository,
      'update' | 'releaseSeats'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'listOfVisitBooking' | 'lockForWrite' | 'move' | 'startRefund'
    >,
    @Inject(VISIT_BOOKING_WALLET)
    private readonly wallet: Pick<VisitBookingWallet, 'giveBack'>,
    @Inject(VISIT_REFUND_REQUESTS)
    private readonly refunds: Pick<VisitRefundRequests, 'request'>,
    @Inject(VISIT_BOOKING_PARTIES)
    private readonly parties: Pick<VisitBookingParties, 'vendorsOf'>,
    @Inject(VISIT_BOOKING_NOTICES)
    private readonly notices: Pick<VisitBookingNotices, 'cancelledByVendor'>,
    @Inject(EventPublisher)
    private readonly events: Pick<EventPublisher, 'publish'>,
    @Inject(VISIT_EARNINGS) private readonly earnings: VisitEarnings,
  ) {}

  async cancel(
    booking: VisitBooking,
    by: 'customer' | 'vendor',
    reason: string | null,
    now: Date,
  ): Promise<VisitBooking> {
    const wasBooked = booking.status === 'booked';
    if (booking.status === 'pending_payment')
      await cancelOpenVisitPayment(this.payments, booking.id);
    const refund = wasBooked ? visitBookingCancelRefund(booking, by, now) : 0;
    const refundStatus =
      refund === 0 ? null : await this.refund(booking, refund);
    await this.bookings.releaseSeats(
      booking.vendorId,
      booking.date,
      booking.startMinute,
      booking.visitors,
    );
    const cancelled = await this.bookings.update(booking.id, {
      status: 'cancelled',
      cancelledAt: now,
      cancelledBy: by,
      cancelReason: reason,
      refundHalalas: refund,
      refundStatus,
      paymentExpiresAt: null,
    });
    if (wasBooked)
      this.events.publish(
        VisitBookingCancelledEvent,
        new VisitBookingCancelledEvent(
          cancelled.id,
          cancelled.vendorId,
          cancelled.date,
          cancelled.startMinute,
          cancelled.endMinute,
          cancelled.visitors,
          by,
        ),
      );
    // A late customer cancel refunds nothing: the paid fee is the vendor's (E1, §4.4).
    const earned =
      wasBooked && by === 'customer' && refund === 0
        ? visitFeeEarning(cancelled, paidFeeOf(cancelled))
        : null;
    if (earned !== null) await this.earnings.earned(earned);
    if (by === 'vendor') {
      const vendor = (await this.parties.vendorsOf([cancelled.vendorId])).get(
        cancelled.vendorId,
      );
      if (vendor !== undefined)
        await this.notices.cancelledByVendor(cancelled, vendor.name);
    }
    return cancelled;
  }

  private async refund(
    booking: VisitBooking,
    halalas: number,
  ): Promise<'pending' | 'refunded'> {
    if (booking.feePaidWith === 'wallet') {
      await this.wallet.giveBack(booking.userId, booking.id, halalas);
      return 'refunded';
    }
    const captured = (await this.payments.listOfVisitBooking(booking.id)).find(
      (payment) => payment.status === 'captured',
    );
    const locked =
      captured === undefined
        ? null
        : await this.payments.lockForWrite(captured.id);
    if (locked?.status === 'captured') {
      await this.payments.startRefund(locked, 'visit_cancel');
      await this.refunds.request(locked.id, booking.id);
    }
    return 'pending';
  }
}
