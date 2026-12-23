import type { FieldError } from '@common/errors/field-error.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { AdhaSeasonCheckContext } from './adha-season-check-context.type';
import type { ReplaceAdhaSeasonDto } from './dto/replace-adha-season.dto';

/**
 * The rules of a season save beyond its DTO (contract §2.2), as VALIDATION_FAILED details;
 * empty when it passes. Instants are compared with the end of `lastBookingDate` in
 * Riyadh (the next day's midnight, excluded).
 */
export function checkAdhaSeason(
  season: ReplaceAdhaSeasonDto,
  context: AdhaSeasonCheckContext,
): FieldError[] {
  const failed = new Map<string, string[]>();
  const add = (field: string, constraint: string) => {
    const constraints = failed.get(field) ?? [];
    if (!constraints.includes(constraint)) constraints.push(constraint);
    failed.set(field, constraints);
  };

  const bookingEnds = RiyadhCalendar.startOf(
    RiyadhCalendar.addDays(season.lastBookingDate, 1),
  );
  const opensAt = new Date(season.bookingOpensAt);
  if (opensAt >= bookingEnds) add('bookingOpensAt', 'afterLastBookingDate');
  if (season.earlyBookingEndsAt !== null) {
    const earlyEnds = new Date(season.earlyBookingEndsAt);
    if (earlyEnds < opensAt) add('earlyBookingEndsAt', 'beforeBookingOpens');
    if (earlyEnds >= bookingEnds)
      add('earlyBookingEndsAt', 'afterLastBookingDate');
  }

  const dates = season.days.map((day) => day.date);
  if (dates.length > 0 && season.lastBookingDate > dates.reduce(latest))
    add('lastBookingDate', 'afterLastDay');

  const lastEidDay = RiyadhCalendar.addDays(season.eidDate, 3);
  season.days.forEach((day, i) => {
    const at = `days.${i}`;
    if (day.date < season.eidDate || day.date > lastEidDay)
      add(`${at}.date`, 'outsideEidDays');
    if (dates.indexOf(day.date) < i) add(`${at}.date`, 'isNotRepeated');
    if (day.date < context.today && !context.savedDates.has(day.date))
      add(`${at}.date`, 'notPast');

    if (new Set(day.allowedCutIds).size < day.allowedCutIds.length)
      add(`${at}.allowedCutIds`, 'isNotRepeated');
    if (day.allowedCutIds.some((id) => !context.activeCutIds.has(id)))
      add(`${at}.allowedCutIds`, 'unknownCut');

    const minutes = day.slots.map((slot) => ({
      start: RiyadhCalendar.minutesOf(slot.start),
      end: RiyadhCalendar.minutesOf(slot.end),
    }));
    minutes.forEach((slot, j) => {
      if (slot.end <= slot.start) {
        add(`${at}.slots.${j}.end`, 'endBeforeStart');
        return;
      }
      const overlaps = minutes
        .slice(0, j)
        .some(
          (other) =>
            other.end > other.start &&
            slot.start < other.end &&
            other.start < slot.end,
        );
      if (overlaps) add(`${at}.slots.${j}`, 'overlaps');
    });
  });
  return [...failed].map(([field, constraints]) => ({ field, constraints }));
}

function latest(a: string, b: string): string {
  return a > b ? a : b;
}
