import type { DayBooking } from './day-booking.type';
import type { VendorWeek } from './vendor-week.type';

/**
 * The orders a vendor takes on a day: the admin's limit (the day's own, else
 * `dailyLimit`), or the vendor's own when it is lower. `CapacityService.reserve` applies
 * the same rule in SQL.
 */
export function ordersLimitOf(
  week: VendorWeek,
  dailyLimit: number,
  booking: Pick<DayBooking, 'ordersLimit'> | undefined,
): number {
  const admin = booking?.ordersLimit ?? dailyLimit;
  return week.ordersPerDay === null
    ? admin
    : Math.min(admin, week.ordersPerDay);
}
