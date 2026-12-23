import { adhaDayLabelOf } from './adha-day-label-of';
import { adhaPhaseOf } from './adha-phase-of';
import type { AdhaSeasonRow } from './adha-season-row.type';
import type { PublicAdhaSeasonResponseDto } from './dto/public-adha-season-response.dto';
import { toCalendarDate } from './to-calendar-date';
import { toTimeOfDay } from './to-time-of-day';

/** The season as customers read it (contract §3.1): no ids, no capacity, no cuts. */
export function toPublicAdhaSeasonResponse(
  row: AdhaSeasonRow,
  now: Date,
): PublicAdhaSeasonResponseDto {
  const eidDate = toCalendarDate(row.eidDate);
  return {
    hijriYear: row.hijriYear,
    phase: adhaPhaseOf(row, now),
    bookingOpensAt: row.bookingOpensAt,
    earlyBookingEndsAt: row.earlyBookingEndsAt,
    lastBookingDate: toCalendarDate(row.lastBookingDate),
    eidDate,
    cancelUntilHoursBefore: row.cancelUntilHoursBefore,
    days: [...row.days]
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map((day) => {
        const date = toCalendarDate(day.date);
        return {
          date,
          ...adhaDayLabelOf(date, eidDate),
          methods: day.methods,
          cookingAllowed: day.cookingAllowed,
          slots: [...day.slots]
            .sort((a, b) => a.startMinute - b.startMinute)
            .map((slot) => ({
              start: toTimeOfDay(slot.startMinute),
              end: toTimeOfDay(slot.endMinute),
            })),
        };
      }),
  };
}
