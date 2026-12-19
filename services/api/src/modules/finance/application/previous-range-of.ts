import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { InstantRange } from '../domain/instant-range.type';
import { instantRangeOf } from './instant-range-of';

/** As many Riyadh days as `from` to `to`, just before `from`: the trend's comparison. */
export function previousRangeOf(
  from: CalendarDate,
  to: CalendarDate,
): InstantRange {
  const days = RiyadhCalendar.daysBetween(from, to) + 1;
  return instantRangeOf(
    RiyadhCalendar.addDays(from, -days),
    RiyadhCalendar.addDays(from, -1),
  );
}
