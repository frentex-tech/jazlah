import type { CalendarDate } from '@common/time/calendar-date.type';

/** A `yyyy-MM-dd` as the value of a `date` column (UTC midnight of that day). */
export function toDateColumn(date: CalendarDate): Date {
  return new Date(`${date}T00:00:00.000Z`);
}
