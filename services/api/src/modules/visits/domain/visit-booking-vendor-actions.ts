import type { VisitBookingMoment } from './visit-booking-moment.type';
import type { VisitBookingVendorAction } from './visit-booking-vendor-action.type';
import type { VisitBooking } from './visit-booking.type';

/**
 * The vendor's actions now (visits.md §2), all from `booked`: `check_in` on the visit day
 * or the day after (Riyadh), `no_show` once `startsAt` passed, `cancel` any time.
 */
export function visitBookingVendorActions(
  booking: Pick<VisitBooking, 'status' | 'startsAt' | 'date'>,
  moment: VisitBookingMoment,
): VisitBookingVendorAction[] {
  if (booking.status !== 'booked') return [];
  const actions: VisitBookingVendorAction[] = [];
  if (booking.date === moment.today || booking.date === moment.yesterday)
    actions.push('check_in');
  if (moment.now >= booking.startsAt) actions.push('no_show');
  actions.push('cancel');
  return actions;
}
