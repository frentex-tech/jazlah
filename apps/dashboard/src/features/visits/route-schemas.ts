import { z } from 'zod';
import { VENDOR_STATUSES, WEEKDAYS } from './types.ts';

// The queries and bodies the vendor visits routes accept (visits.md §5.3, animals.md §4.1). Route files may export only
// their handlers. The mock (backend.mock.ts) checks with the same rules, as the API does.

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const SLOTS_MAX = 8;

type RuleIn = { closed: boolean; slots: { start: string; end: string; capacity: number }[] };

/** visits.md §3.6: the names of the slot rules a day rule breaks, [] when it is fine. All of them sit on `slots`. */
export function dayRuleErrors({ closed, slots }: RuleIn): string[] {
  const errors = new Set<string>();
  if (closed && slots.length) errors.add('closedHasSlots');
  if (!closed && !slots.length) errors.add('openWithoutSlots');
  if (slots.length > SLOTS_MAX) errors.add('maxSlots');
  slots.forEach((s, i) => {
    if (!Number.isInteger(s.capacity) || s.capacity < 1 || s.capacity > 500) errors.add('capacity');
    if (!HHMM.test(s.start) || !HHMM.test(s.end)) return void errors.add('timeFormat');
    const [a, b] = [minutes(s.start), minutes(s.end)];
    if (a % 15 || b % 15) errors.add('quarterHour');
    if (a >= b) errors.add('startBeforeEnd');
    const prev = slots[i - 1];
    if (prev && HHMM.test(prev.start) && HHMM.test(prev.end)) {
      if (a < minutes(prev.start)) errors.add('inOrder');
      else if (a < minutes(prev.end)) errors.add('noOverlap');
    }
  });
  return [...errors];
}

export const DayRuleSchema = z
  .object({ closed: z.boolean(), slots: z.array(z.object({ start: z.string().max(5), end: z.string().max(5), capacity: z.number() })).max(50) })
  .superRefine((rule, ctx) => {
    for (const e of dayRuleErrors(rule)) ctx.addIssue({ code: 'custom', path: ['slots'], message: e });
  });

export const WeekdaySchema = z.enum(WEEKDAYS);
export const DaySchema = z.iso.date();
/** The path params, so a refusal names its field. */
export const WeekdaySchemaParam = z.object({ weekday: WeekdaySchema });
export const DaySchemaParam = z.object({ date: DaySchema });

/** §5.3 PUT /vendor/visit-settings: every field required, `farm` may be null; `visitsEnabled` is the admin's (dropped). */
export const VisitSettingsWriteSchema = z.object({
  visitFeeHalalas: z.number().int().min(0).max(100_000),
  feeCreditAvailable: z.boolean(),
  farm: z.object({ latitude: z.number().min(16).max(33), longitude: z.number().min(34).max(56), address: z.string().trim().min(2).max(200), instructions: z.object({ ar: z.string().trim().max(500).nullable(), en: z.string().trim().max(500).nullable() }).nullable().default(null) }).nullable(),
});

export const CancelVisitSchema = z.object({ reason: z.string().trim().min(2).max(300) });
export const CancelAnimalSchema = z.object({ note: z.string().trim().min(3).max(300) });

/** Days from `from` to `to` (yyyy-MM-dd, UTC midnight on both, so no zone drift). */
export const spanDays = (from: string, to: string) => (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;

/** §5.3 calendar: at most 31 days asked at once (from..to inclusive), the past allowed. */
export const CalendarQuerySchema = z
  .object({ from: DaySchema, to: DaySchema })
  .refine((q) => spanDays(q.from, q.to) >= 0 && spanDays(q.from, q.to) <= 30, { path: ['to'], message: 'range' });

/** §5.3 bookings list: `to − from` up to 31, `status` a comma list of the five vendor statuses. */
export const BookingListQuerySchema = z
  .object({
    from: DaySchema.optional(),
    to: DaySchema.optional(),
    status: z
      .string()
      .refine((s) => s.split(',').every((v) => (VENDOR_STATUSES as readonly string[]).includes(v)), 'status')
      .transform((s) => s.split(',') as (typeof VENDOR_STATUSES)[number][])
      .optional(),
    cursor: z.string().max(200).optional(),
  })
  .refine((q) => !q.from || !q.to || (spanDays(q.from, q.to) >= 0 && spanDays(q.from, q.to) <= 31), { path: ['to'], message: 'range' });
