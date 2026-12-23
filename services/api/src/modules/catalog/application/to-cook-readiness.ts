import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { CookingDay } from '../domain/cooking-day.type';
import type { CookReadiness } from './cook-readiness.type';

const MINUTE_MS = 60_000;

/**
 * The cooking day as of `now`: null when no day is open; otherwise the day, and the
 * whole minutes until its delivery window starts in Riyadh (rounded up, 0 once it has
 * started).
 */
export function toCookReadiness(
  day: CookingDay,
  now: Date,
): CookReadiness | null {
  if (day.earliestDate === null || day.windowStart === null) {
    return null;
  }
  const start =
    RiyadhCalendar.startOf(day.earliestDate).getTime() +
    RiyadhCalendar.minutesOf(day.windowStart) * MINUTE_MS;
  return {
    date: day.earliestDate,
    readyInMinutes: Math.max(0, Math.ceil((start - now.getTime()) / MINUTE_MS)),
    sameDayCutoff: day.sameDayCutoff,
  };
}
