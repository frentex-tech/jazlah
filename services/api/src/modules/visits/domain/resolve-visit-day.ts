import type { ResolvedVisitDay } from './resolved-visit-day.type';
import type { VisitOverride } from './visit-override.type';
import type { VisitWeekSlots } from './visit-week-slots.type';
import type { VisitWeekday } from './visit-weekday.type';

/**
 * A vendor's slots on `date` (a Riyadh day, `yyyy-MM-dd`, which falls on `weekday`;
 * visits.md D3): its date override, else its weekday override, else the admin default for
 * that weekday. A default weekday with no slots is closed.
 */
export function resolveVisitDay(
  date: string,
  weekday: VisitWeekday,
  defaults: VisitWeekSlots,
  overrides: readonly VisitOverride[],
): ResolvedVisitDay {
  const chosen =
    overrides.find((override) => override.date === date) ??
    overrides.find((override) => override.weekday === weekday);
  if (chosen !== undefined)
    return {
      source: chosen.date === null ? 'weekday' : 'date',
      closed: chosen.closed,
      slots: chosen.closed ? [] : chosen.slots,
    };
  const slots = defaults[weekday];
  return { source: 'default', closed: slots.length === 0, slots };
}
