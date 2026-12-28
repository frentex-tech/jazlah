import { DomainEvent } from '@common/events/domain-event';

/**
 * A visit booking became `booked` (visits.md §6), published in its transaction so it is
 * delivered after the commit. Carries the realtime payload's facts.
 */
export class VisitBookedEvent extends DomainEvent<'visits.booking.booked'> {
  static readonly eventName = 'visits.booking.booked';

  constructor(
    readonly bookingId: string,
    readonly vendorId: string,
    readonly date: string,
    readonly startMinute: number,
    readonly endMinute: number,
    readonly visitors: number,
  ) {
    super();
  }
}
