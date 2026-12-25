import type { FieldError } from '@common/errors/field-error.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { AdhaSeasonCheckContext } from './adha-season-check-context.type';
import type { ReplaceAdhaSeasonDto } from './dto/replace-adha-season.dto';

/**
 * The rules of a season save beyond its DTO (contract §2.2), as VALIDATION_FAILED details;
 * empty when it passes. Instants are compared with the end of `lastBookingDate` in
 * Riyadh (the next day's midnight, excluded). A rule reading a field the DTO refused
 * (`context.invalidFields`) is skipped, so both kinds answer in one pass (QA ADH-F5).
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
  const invalid = context.invalidFields ?? [];
  const usable = (...fields: string[]) =>
    fields.every(
      (field) =>
        !invalid.some((bad) => field === bad || field.startsWith(`${bad}.`)),
    );

  const lastBooking = usable('lastBookingDate');
  const bookingEnds = lastBooking
    ? RiyadhCalendar.startOf(RiyadhCalendar.addDays(season.lastBookingDate, 1))
    : null;
  const opensAt = usable('bookingOpensAt')
    ? new Date(season.bookingOpensAt)
    : null;
  if (opensAt !== null && bookingEnds !== null && opensAt >= bookingEnds)
    add('bookingOpensAt', 'afterLastBookingDate');
  if (season.earlyBookingEndsAt !== null && usable('earlyBookingEndsAt')) {
    const earlyEnds = new Date(season.earlyBookingEndsAt);
    if (opensAt !== null && earlyEnds < opensAt)
      add('earlyBookingEndsAt', 'beforeBookingOpens');
    if (bookingEnds !== null && earlyEnds >= bookingEnds)
      add('earlyBookingEndsAt', 'afterLastBookingDate');
  }

  if (!usable('days')) return toFieldErrorList(failed);
  const dates = season.days.map((day, i) =>
    usable(`days.${i}.date`) ? day.date : null,
  );
  const known = dates.filter((date): date is string => date !== null);
  if (
    lastBooking &&
    usable(...season.days.map((_day, i) => `days.${i}.date`)) &&
    known.length > 0 &&
    season.lastBookingDate > known.reduce(latest)
  )
    add('lastBookingDate', 'afterLastDay');

  const lastEidDay = usable('eidDate')
    ? RiyadhCalendar.addDays(season.eidDate, 3)
    : null;
  season.days.forEach((day, i) => {
    const at = `days.${i}`;
    const date = dates[i];
    if (date !== null) {
      if (lastEidDay !== null && (date < season.eidDate || date > lastEidDay))
        add(`${at}.date`, 'outsideEidDays');
      if (dates.indexOf(date) < i) add(`${at}.date`, 'isNotRepeated');
      if (date < context.today && !context.savedDates.has(date))
        add(`${at}.date`, 'notPast');
    }

    if (usable(`${at}.allowedCutIds`)) {
      if (new Set(day.allowedCutIds).size < day.allowedCutIds.length)
        add(`${at}.allowedCutIds`, 'isNotRepeated');
      if (day.allowedCutIds.some((id) => !context.activeCutIds.has(id)))
        add(`${at}.allowedCutIds`, 'unknownCut');
    }

    if (!usable(`${at}.slots`)) return;
    const minutes = day.slots.map((slot, j) =>
      usable(`${at}.slots.${j}.start`, `${at}.slots.${j}.end`)
        ? {
            start: RiyadhCalendar.minutesOf(slot.start),
            end: RiyadhCalendar.minutesOf(slot.end),
          }
        : null,
    );
    minutes.forEach((slot, j) => {
      if (slot === null) return;
      if (slot.end <= slot.start) {
        add(`${at}.slots.${j}.end`, 'endBeforeStart');
        return;
      }
      const overlaps = minutes
        .slice(0, j)
        .some(
          (other) =>
            other !== null &&
            other.end > other.start &&
            slot.start < other.end &&
            other.start < slot.end,
        );
      if (overlaps) add(`${at}.slots.${j}`, 'overlaps');
    });
  });
  return toFieldErrorList(failed);
}

function toFieldErrorList(failed: Map<string, string[]>): FieldError[] {
  return [...failed].map(([field, constraints]) => ({ field, constraints }));
}

function latest(a: string, b: string): string {
  return a > b ? a : b;
}
