import type { OccasionAvailability } from './occasion-availability.type';
import type { OccasionDayRules } from './occasion-day-rules.type';

/**
 * The event days a request can choose (contract §5.1), all in the Riyadh calendar:
 * - `earliestDate` is today + `leadDays`, one day more once now is past the cut-off time
 *   (12:00 still counts as before a 12:00 cut-off; 12:01 does not);
 * - the days run from it to the end of the horizon;
 * - a day is `closed` when an operations closed day covers it (scope `both` or this
 *   fulfilment), else `full` when no carcasses remain, else `available`;
 * - `remaining` is `carcassesPerDay` less the carcasses held that day, never below 0, and 0
 *   on a closed day.
 */
export function computeOccasionDays(
  rules: OccasionDayRules,
): OccasionAvailability {
  const late =
    rules.cutoffMinute !== null && rules.minuteOfDay > rules.cutoffMinute;
  const days = rules.horizon.slice(rules.leadDays + (late ? 1 : 0));
  return {
    earliestDate: days[0] ?? null,
    days: days.map((date) => {
      const closed = rules.closedDays.some(
        (day) =>
          day.date === date &&
          (day.scope === 'both' || day.scope === rules.fulfilment),
      );
      const remaining = Math.max(
        0,
        rules.carcassesPerDay - (rules.booked.get(date) ?? 0),
      );
      if (closed) return { date, status: 'closed', remaining: 0 };
      return {
        date,
        status: remaining === 0 ? 'full' : 'available',
        remaining,
      };
    }),
  };
}
