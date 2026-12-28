import { Inject, Injectable } from '@nestjs/common';
import { EventPublisher } from '@infra/event-bus/event-publisher';
import { VisitBookedEvent } from '../domain/events/visit-booked.event';
import {
  VISIT_BOOKING_NOTICES,
  type VisitBookingNotices,
} from '../domain/ports/visit-booking-notices.port';
import {
  VISIT_BOOKING_PARTIES,
  type VisitBookingParties,
} from '../domain/ports/visit-booking-parties.port';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import type { VisitBooking } from '../domain/visit-booking.type';

/**
 * Makes a locked booking `booked` in the caller's transaction (visits.md §2): free, paid
 * from the wallet, or captured online (`paidWith`). Publishes `VisitBookedEvent` (the
 * vendor's realtime, after the commit) and writes the customer's `visit_booked`.
 */
@Injectable()
export class VisitBookingBooker {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<VisitBookingRepository, 'update'>,
    @Inject(VISIT_BOOKING_PARTIES)
    private readonly parties: Pick<VisitBookingParties, 'vendorsOf'>,
    @Inject(VISIT_BOOKING_NOTICES)
    private readonly notices: Pick<VisitBookingNotices, 'booked'>,
    @Inject(EventPublisher)
    private readonly events: Pick<EventPublisher, 'publish'>,
  ) {}

  async book(
    booking: VisitBooking,
    paidWith: 'mada' | 'card' | 'wallet' | null,
    now: Date,
  ): Promise<VisitBooking> {
    const booked = await this.bookings.update(booking.id, {
      status: 'booked',
      bookedAt: now,
      paymentExpiresAt: null,
      ...(paidWith === null ? {} : { feePaidWith: paidWith, feePaidAt: now }),
    });
    this.events.publish(
      VisitBookedEvent,
      new VisitBookedEvent(
        booked.id,
        booked.vendorId,
        booked.date,
        booked.startMinute,
        booked.endMinute,
        booked.visitors,
      ),
    );
    const vendor = (await this.parties.vendorsOf([booked.vendorId])).get(
      booked.vendorId,
    );
    if (vendor !== undefined) await this.notices.booked(booked, vendor.name);
    return booked;
  }
}
