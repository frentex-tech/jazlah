import type { AuditSnapshot } from '@infra/audit/audit-snapshot.type';
import type { AdhaSeasonRow } from './adha-season-row.type';
import { toCalendarDate } from './to-calendar-date';
import { toTimeOfDay } from './to-time-of-day';

/** The season's fields for its audit entry; `days` as `date start–end×capacity, …; …`. */
export function adhaSeasonSnapshot(row: AdhaSeasonRow): AuditSnapshot {
  return {
    hijriYear: String(row.hijriYear),
    isActive: String(row.isActive),
    bookingOpensAt: row.bookingOpensAt.toISOString(),
    earlyBookingEndsAt: row.earlyBookingEndsAt?.toISOString() ?? null,
    lastBookingDate: toCalendarDate(row.lastBookingDate),
    eidDate: toCalendarDate(row.eidDate),
    cancelUntilHoursBefore: String(row.cancelUntilHoursBefore),
    days:
      row.days
        .map(
          (day) =>
            `${toCalendarDate(day.date)} ${day.methods}${day.cookingAllowed ? ' cooking' : ''} ` +
            day.slots
              .map(
                (slot) =>
                  `${toTimeOfDay(slot.startMinute)}–${toTimeOfDay(slot.endMinute)}×${slot.capacity}`,
              )
              .join(', '),
        )
        .join('; ') || null,
  };
}
