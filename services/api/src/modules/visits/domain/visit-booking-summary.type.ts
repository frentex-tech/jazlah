import type { VisitBookingStatus } from './visit-booking-status.type';

/** What other modules (reserved animals, #167) read of a visit booking. */
export type VisitBookingSummary = Readonly<{
  id: string;
  vendorId: string;
  userId: string;
  status: VisitBookingStatus;
  /** visits.md §3.4: the fee when credit is allowed, paid, not refunded and checked in or completed; else 0. */
  feeCreditHalalas: number;
}>;
