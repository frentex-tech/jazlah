import { RiyadhCalendar } from '@common/time/riyadh-calendar';

/** Every Riyadh day from `from` to `to`, both included; none when `to` is earlier. */
export function visitDaysBetween(from: string, to: string): string[] {
  const count = RiyadhCalendar.daysBetween(from, to) + 1;
  return Array.from({ length: Math.max(0, count) }, (_, i) =>
    RiyadhCalendar.addDays(from, i),
  );
}
