import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { DayBooking } from './day-booking.type';
import type { VendorWeek } from './vendor-week.type';

/** Whether the vendor itself is closed on `date`: its word on that one day, else its week. */
export function isClosedByVendor(
  week: VendorWeek,
  date: CalendarDate,
  booking: Pick<DayBooking, 'isClosedByVendor'> | undefined,
): boolean {
  return (
    booking?.isClosedByVendor ??
    week.closedWeekdays.includes(RiyadhCalendar.dayOfWeek(date))
  );
}
