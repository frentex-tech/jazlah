// The season PUT's cross-field rules (docs/contracts/v11-part3/adha.md §2.2), for the mock only: the BFF's zod schema
// checks each field's type and range, the API (or this) checks the rest. Pure, so the unit tests run it under node.
import { addDays } from '../../lib/date.ts';

type Body = {
  bookingOpensAt: string;
  earlyBookingEndsAt: string | null;
  lastBookingDate: string;
  eidDate: string;
  days: { date: string; allowedCutIds: string[]; slots: { start: string; end: string }[] }[];
};
export type Issue = { field: string; constraints: string[] };

/** The end of a Riyadh day as an instant (UTC+3, no daylight saving). */
const endOf = (day: string) => Date.parse(`${day}T20:59:59.999Z`);

export function seasonIssues(b: Body, ctx: { today: string; savedDates: string[]; cutIds: string[] }): Issue[] {
  const out: Issue[] = [];
  const add = (field: string, constraint: string) => out.push({ field, constraints: [constraint] });
  const last = endOf(b.lastBookingDate);
  if (Date.parse(b.bookingOpensAt) > last) add('bookingOpensAt', 'afterLastBookingDate');
  if (b.earlyBookingEndsAt !== null) {
    if (Date.parse(b.earlyBookingEndsAt) < Date.parse(b.bookingOpensAt)) add('earlyBookingEndsAt', 'beforeBookingOpens');
    else if (Date.parse(b.earlyBookingEndsAt) > last) add('earlyBookingEndsAt', 'afterLastBookingDate');
  }
  const lastDay = b.days.map((d) => d.date).sort().at(-1);
  if (lastDay && b.lastBookingDate > lastDay) add('lastBookingDate', 'afterLastDay');
  b.days.forEach((d, i) => {
    if (d.date < b.eidDate || d.date > addDays(b.eidDate, 3)) add(`days.${i}.date`, 'outsideEidDays');
    else if (b.days.findIndex((x) => x.date === d.date) !== i) add(`days.${i}.date`, 'isNotRepeated');
    else if (d.date < ctx.today && !ctx.savedDates.includes(d.date)) add(`days.${i}.date`, 'notPast');
    if (d.allowedCutIds.some((id) => !ctx.cutIds.includes(id))) add(`days.${i}.allowedCutIds`, 'unknownCut');
    else if (new Set(d.allowedCutIds).size !== d.allowedCutIds.length) add(`days.${i}.allowedCutIds`, 'isNotRepeated');
    d.slots.forEach((s, j) => {
      if (s.end <= s.start) add(`days.${i}.slots.${j}.end`, 'endBeforeStart');
      else if (d.slots.some((o, k) => k !== j && o.end > o.start && s.start < o.end && o.start < s.end)) add(`days.${i}.slots.${j}`, 'overlaps');
    });
  });
  return out;
}
