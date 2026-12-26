import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * When a buy request expires (feed.md §2.3): the earlier of the end of `neededBy`
 * (23:59:59 Riyadh) and `createdAt + buyRequestDays`. An edit recomputes it from the
 * original `createdAt`, so editing never extends a request's life.
 */
export function buyRequestExpiresAt(
  createdAt: Date,
  neededBy: CalendarDate | null,
  buyRequestDays: number,
): Date {
  const longest = createdAt.getTime() + buyRequestDays * DAY_MS;
  if (neededBy === null) return new Date(longest);
  const endOfDay =
    RiyadhCalendar.startOf(RiyadhCalendar.addDays(neededBy, 1)).getTime() -
    1000;
  return new Date(Math.min(endOfDay, longest));
}
