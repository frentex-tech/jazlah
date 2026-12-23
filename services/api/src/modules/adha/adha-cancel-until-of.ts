import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';

/**
 * Until when a customer may cancel an Eid al-Adha order (contract §4.6): the slot's
 * start on its day in Riyadh, `hoursBefore` hours earlier (the season's
 * `cancelUntilHoursBefore`, 0 to 168).
 */
export function adhaCancelUntilOf(
  date: CalendarDate,
  startMinute: number,
  hoursBefore: number,
): Date {
  return new Date(
    RiyadhCalendar.startOf(date).getTime() +
      (startMinute - hoursBefore * 60) * 60_000,
  );
}
