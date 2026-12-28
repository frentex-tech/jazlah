import { VISIT_BOOKING_RULES } from './visit-booking-rules.constants';
import type { VisitBooking } from './visit-booking.type';

/**
 * What a cancel owes back (visits.md §4.2): the whole paid fee when the vendor cancels, or
 * the customer cancels at least 24 h before `startsAt`; else 0 (nothing paid, or late).
 */
export function visitBookingCancelRefund(
  booking: Pick<VisitBooking, 'feeHalalas' | 'feePaidAt' | 'startsAt'>,
  by: 'customer' | 'vendor',
  now: Date,
): number {
  if (booking.feePaidAt === null) return 0;
  if (by === 'vendor') return booking.feeHalalas;
  return now.getTime() <=
    booking.startsAt.getTime() - VISIT_BOOKING_RULES.freeCancelMs
    ? booking.feeHalalas
    : 0;
}
