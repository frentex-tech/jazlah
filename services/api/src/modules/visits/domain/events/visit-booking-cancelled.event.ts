import { DomainEvent } from '@common/events/domain-event';

/** A `booked` visit booking was cancelled by the customer or the vendor (visits.md §6). */
export class VisitBookingCancelledEvent extends DomainEvent<'visits.booking.cancelled'> {
  static readonly eventName = 'visits.booking.cancelled';

  constructor(
    readonly bookingId: string,
    readonly vendorId: string,
    readonly date: string,
    readonly startMinute: number,
    readonly endMinute: number,
    readonly visitors: number,
    readonly cancelledBy: 'customer' | 'vendor',
  ) {
    super();
  }
}
