import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import {
  VISIT_BOOKING_PARTIES,
  type VisitBookingParties,
} from '../domain/ports/visit-booking-parties.port';
import type { VisitBooking } from '../domain/visit-booking.type';
import type { VisitBookingView } from './visit-booking-view.type';
import { visitBookingMomentOf } from './visit-booking-moment-of';
import type { VisitPaymentView } from './visit-payment-view.type';
import { visitPaymentReturnUrl } from './visit-payment-return-url';

/**
 * Builds booking views from stored state only, so an action's answer is the next GET
 * (visits.md conventions): the hosted page is the one kept on the attempt, shown while
 * the booking is `pending_payment`, its hold alive and the attempt `initiated`.
 */
@Injectable()
export class VisitBookingViews {
  constructor(
    @Inject(VISIT_BOOKING_PARTIES)
    private readonly parties: VisitBookingParties,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<PaymentRepository, 'listOfVisitBooking'>,
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async load(bookings: readonly VisitBooking[]): Promise<VisitBookingView[]> {
    const moment = visitBookingMomentOf(this.clock.now());
    const [vendors, customers, payments] = await Promise.all([
      this.parties.vendorsOf(bookings.map((booking) => booking.vendorId)),
      this.parties.customersOf(bookings.map((booking) => booking.userId)),
      Promise.all(
        bookings.map((booking) => this.payments.listOfVisitBooking(booking.id)),
      ),
    ]);
    return bookings.map((booking, index) => {
      const attempt = payments[index][0];
      return {
        booking,
        vendor: vendors.get(booking.vendorId) ?? null,
        customer: customers.get(booking.userId) ?? null,
        payment:
          attempt === undefined
            ? null
            : {
                attempt,
                nextAction: this.nextAction(booking, attempt, moment.now),
              },
        moment,
      };
    });
  }

  async one(booking: VisitBooking): Promise<VisitBookingView> {
    const [view] = await this.load([booking]);
    return view;
  }

  private nextAction(
    booking: VisitBooking,
    attempt: VisitPaymentView['attempt'],
    now: Date,
  ): VisitPaymentView['nextAction'] {
    const base = this.config.publicBaseUrl;
    if (
      base === undefined ||
      booking.status !== 'pending_payment' ||
      booking.paymentExpiresAt === null ||
      booking.paymentExpiresAt <= now ||
      attempt.status !== 'initiated' ||
      attempt.redirectUrl === null
    )
      return null;
    return {
      type: 'redirect',
      redirectUrl: attempt.redirectUrl,
      returnUrl: visitPaymentReturnUrl(attempt, booking.id, base),
    };
  }
}
