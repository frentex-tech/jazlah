import { RiyadhCalendar } from '@common/time/riyadh-calendar';

const MINUTE_MS = 60_000;

/**
 * When a cooking job is due (contract kitchens.md §2.2): the Riyadh day `date` at the
 * delivery window's start. ASSUMPTION: an order without a window (none is expected for
 * delivery) is due at the day's start.
 */
export function dueAtOf(
  date: string,
  window: Readonly<{ start: string }> | null,
): Date {
  return new Date(
    RiyadhCalendar.startOf(date).getTime() +
      RiyadhCalendar.minutesOf(window?.start ?? '00:00') * MINUTE_MS,
  );
}
