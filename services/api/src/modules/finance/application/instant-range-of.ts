import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { InstantRange } from '../domain/instant-range.type';

/** The instants of Riyadh days `from` to `to`, both included; an absent end is open. */
export function instantRangeOf(
  from: CalendarDate | null,
  to: CalendarDate | null,
): InstantRange {
  return {
    start: from === null ? null : RiyadhCalendar.startOf(from),
    end:
      to === null
        ? null
        : RiyadhCalendar.startOf(RiyadhCalendar.addDays(to, 1)),
  };
}
