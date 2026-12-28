import type { VisitBookingStatus } from './visit-booking-status.type';

/** The vendor and admin booking lists' filter (visits.md §5.3, §5.4); a missing key filters nothing. */
export type VisitBookingListFilter = Readonly<{
  vendorId?: string;
  statuses?: readonly VisitBookingStatus[];
  /** Riyadh days, inclusive. */
  from?: string;
  to?: string;
  /** Only bookings that reached `booked` (the vendor's list). */
  bookedOnly: boolean;
}>;
