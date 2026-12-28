import type { VisitBooking } from './visit-booking.type';

/**
 * What an animal registered from the booking may take off its price (visits.md §3.4,
 * §4.3): the fee when credit is allowed, the fee was paid and not refunded, and the
 * booking is `checked_in` or `completed`; else 0.
 */
export function visitBookingFeeCredit(
  booking: Pick<
    VisitBooking,
    | 'feeCreditAvailable'
    | 'feeHalalas'
    | 'feePaidAt'
    | 'refundStatus'
    | 'status'
  >,
): number {
  return booking.feeCreditAvailable &&
    booking.feePaidAt !== null &&
    booking.refundStatus === null &&
    (booking.status === 'checked_in' || booking.status === 'completed')
    ? booking.feeHalalas
    : 0;
}
