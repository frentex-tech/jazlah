import { VISIT_BOOKING_RULES } from './visit-booking-rules.constants';
import type { VisitBooking } from './visit-booking.type';

/**
 * What an animal registered from the booking may take off its price (visits.md §3.4,
 * §4.3): the fee when credit is allowed, the fee was paid and not refunded, and the
 * booking is `checked_in`, or `completed` less than 7 days before `now`; else 0.
 */
export function visitBookingFeeCredit(
  booking: Pick<
    VisitBooking,
    | 'feeCreditAvailable'
    | 'feeHalalas'
    | 'feePaidAt'
    | 'refundStatus'
    | 'status'
    | 'completedAt'
  >,
  now: Date,
): number {
  const open =
    booking.status === 'checked_in' ||
    (booking.status === 'completed' &&
      booking.completedAt !== null &&
      now.getTime() <
        booking.completedAt.getTime() + VISIT_BOOKING_RULES.feeCreditMs);
  return booking.feeCreditAvailable &&
    booking.feePaidAt !== null &&
    booking.refundStatus === null &&
    open
    ? booking.feeHalalas
    : 0;
}
