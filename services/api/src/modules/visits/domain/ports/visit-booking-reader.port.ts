import type { VisitBookingSummary } from '../visit-booking-summary.type';

/** Reads one visit booking for another module (#167 registers animals from it). */
export interface VisitBookingReader {
  /** Null for an unknown id or another vendor's booking. */
  findForVendor(
    bookingId: string,
    vendorId: string,
  ): Promise<VisitBookingSummary | null>;
  /** The same, with the booking row locked for the caller's transaction (its credit read once, against the lapse sweep). */
  lockForVendor(
    bookingId: string,
    vendorId: string,
  ): Promise<VisitBookingSummary | null>;
}

export const VISIT_BOOKING_READER = Symbol('VISIT_BOOKING_READER');
