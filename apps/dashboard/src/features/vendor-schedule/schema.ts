// The API's rules (SetVendorScheduleDto, SetVendorScheduleDayDto), checked at our routes and on the page.
import { z } from 'zod';
import type { ScheduleDay, ScheduleWeek } from './types.ts';

export const WeekSchema = z.object({
  closedWeekdays: z.array(z.number().int().min(0).max(6)).max(7).refine((d) => new Set(d).size === d.length, 'arrayUnique'),
  ordersPerDay: z.number().int().min(1).max(100000).nullable(),
}) satisfies z.ZodType<ScheduleWeek>;
export const DaySchema = z.object({ isOpen: z.boolean() });

/** What the page says of a day; the platform's own closing wins over the store's word. */
export function dayStatus(d: ScheduleDay): 'platform' | 'closed' | 'full' | 'open' {
  if (d.platformClosed === 'both') return 'platform';
  if (!d.isOpen) return 'closed';
  return d.ordersBooked >= d.ordersLimit ? 'full' : 'open';
}

/** The orders-a-day field: empty is the admin's limit (null), undefined when it is refused. */
export function ordersOf(typed: string, max: number): number | null | undefined {
  const s = typed.trim();
  if (s === '') return null;
  const n = /^\d{1,6}$/.test(s) ? Number(s) : NaN;
  return n >= 1 && n <= max ? n : undefined;
}
