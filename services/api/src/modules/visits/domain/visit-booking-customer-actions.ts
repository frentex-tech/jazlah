import type { VisitBookingCustomerAction } from './visit-booking-customer-action.type';
import type { VisitBooking } from './visit-booking.type';

/**
 * The customer's actions now (visits.md §2): `pay` and `cancel` while `pending_payment`
 * (before the hold ends), `cancel` while `booked` and before `startsAt`.
 */
export function visitBookingCustomerActions(
  booking: Pick<VisitBooking, 'status' | 'startsAt' | 'paymentExpiresAt'>,
  now: Date,
): VisitBookingCustomerAction[] {
  if (booking.status === 'pending_payment')
    return booking.paymentExpiresAt !== null && booking.paymentExpiresAt > now
      ? ['pay', 'cancel']
      : [];
  if (booking.status === 'booked' && now < booking.startsAt) return ['cancel'];
  return [];
}
