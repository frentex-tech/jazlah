import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import {
  VISIT_BOOKING_PARTIES,
  type VisitBookingParties,
} from '../domain/ports/visit-booking-parties.port';
import type { VisitBooking } from '../domain/visit-booking.type';
import type { VisitBookingDetailView } from './visit-booking-detail-view.type';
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
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'listForBooking' | 'bookingsWithTakenCredit'
    >,
  ) {}

  async load(bookings: readonly VisitBooking[]): Promise<VisitBookingView[]> {
    const moment = visitBookingMomentOf(this.clock.now());
    const [vendors, customers, payments, credited] = await Promise.all([
      this.parties.vendorsOf(bookings.map((booking) => booking.vendorId)),
      this.parties.customersOf(bookings.map((booking) => booking.userId)),
      Promise.all(
        bookings.map((booking) => this.payments.listOfVisitBooking(booking.id)),
      ),
      this.animals.bookingsWithTakenCredit(
        bookings.map((booking) => booking.id),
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
        creditTaken: credited.has(booking.id),
        moment,
      };
    });
  }

  /** The detail, with the booking's animals (animals.md §4.5); lists use `load`, without them. */
  async one(booking: VisitBooking): Promise<VisitBookingDetailView> {
    const [[view], animals] = await Promise.all([
      this.load([booking]),
      this.animals.listForBooking(booking.id),
    ]);
    return { ...view, animals };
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
