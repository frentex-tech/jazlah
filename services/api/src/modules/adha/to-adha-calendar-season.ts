import type { AdhaCalendarSeason } from '@modules/scheduling';
import { adhaDayLabelOf } from './adha-day-label-of';
import type { AdhaSeasonRow } from './adha-season-row.type';
import { toCalendarDate } from './to-calendar-date';
import { toTimeOfDay } from './to-time-of-day';

/** The season as scheduling's checkout reads it (`AdhaCalendar`): days by date, slots by start. */
export function toAdhaCalendarSeason(row: AdhaSeasonRow): AdhaCalendarSeason {
  const eidDate = toCalendarDate(row.eidDate);
  return {
    lastBookingDate: toCalendarDate(row.lastBookingDate),
    days: [...row.days]
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map((day) => {
        const date = toCalendarDate(day.date);
        return {
          date,
          ...adhaDayLabelOf(date, eidDate),
          methods: day.methods,
          cookingAllowed: day.cookingAllowed,
          allowedCutIds: [...day.allowedCutIds],
          slots: [...day.slots]
            .sort((a, b) => a.startMinute - b.startMinute)
            .map((slot) => ({
              id: slot.id,
              start: toTimeOfDay(slot.startMinute),
              end: toTimeOfDay(slot.endMinute),
              capacity: slot.capacity,
            })),
        };
      }),
  };
}
