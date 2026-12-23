import type { CalendarDate } from '@common/time/calendar-date.type';

/** A `date` column (UTC midnight of the day) as its `yyyy-MM-dd`. */
export function toCalendarDate(column: Date): CalendarDate {
  return column.toISOString().slice(0, 10);
}
