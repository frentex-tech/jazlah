import type { LocalizedText } from '@common/i18n/localized-text.type';
import { adhaDayLabelOf } from './adha-day-label-of';
import { adhaPhaseOf } from './adha-phase-of';
import type { AdhaSeasonRow } from './adha-season-row.type';
import type { AdhaSeasonResponseDto } from './dto/adha-season-response.dto';
import { toCalendarDate } from './to-calendar-date';
import { toTimeOfDay } from './to-time-of-day';

/**
 * The season as the admin reads it (contract §2.1): days by date, slots by start, each
 * day's capacity the sum of its slots', cuts in the order saved (one no longer in the
 * catalog is left out).
 */
export function toAdhaSeasonResponse(
  row: AdhaSeasonRow,
  cutNames: ReadonlyMap<string, LocalizedText>,
  updatedByName: string,
  now: Date,
): AdhaSeasonResponseDto {
  const eidDate = toCalendarDate(row.eidDate);
  return {
    id: row.id,
    hijriYear: row.hijriYear,
    isActive: row.isActive,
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
        const slots = [...day.slots].sort(
          (a, b) => a.startMinute - b.startMinute,
        );
        return {
          date,
          ...adhaDayLabelOf(date, eidDate),
          methods: day.methods,
          cookingAllowed: day.cookingAllowed,
          allowedCuts: day.allowedCutIds.flatMap((id) => {
            const name = cutNames.get(id);
            return name === undefined ? [] : [{ id, name: { ...name } }];
          }),
          slots: slots.map((slot) => ({
            id: slot.id,
            start: toTimeOfDay(slot.startMinute),
            end: toTimeOfDay(slot.endMinute),
            capacity: slot.capacity,
          })),
          capacity: slots.reduce((sum, slot) => sum + slot.capacity, 0),
        };
      }),
    updatedAt: row.updatedAt,
    updatedBy: { id: row.updatedById, name: updatedByName },
  };
}
