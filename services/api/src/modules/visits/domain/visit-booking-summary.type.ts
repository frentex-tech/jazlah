import type { VisitBookingStatus } from './visit-booking-status.type';

/** What other modules (reserved animals, #167) read of a visit booking. */
export type VisitBookingSummary = Readonly<{
  id: string;
  /** Shown `VS-<number>`. */
  number: number;
  vendorId: string;
  userId: string;
  status: VisitBookingStatus;
  feeHalalas: number;
  /** visits.md §3.4: the fee when credit is allowed, paid, not refunded and checked in or completed under 7 days ago; else 0. */
  feeCreditHalalas: number;
}>;
