// The admin bookings query (visits.md §5.4): `from`/`to` are days as for the vendor list (§5.3: `to − from` up to 31).
// Relative imports with extensions: the unit test runs under plain node. Route files may export only their handlers.
import { z } from 'zod';
import { STATUSES } from './types.ts';

/** §5.3: the longest day range a bookings list takes. */
export const RANGE_DAYS = 31;
/** The days from `from` to `to` (both `YYYY-MM-DD`). */
const span = (from: string, to: string) => (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
/** Whether the list can ask this range: either end alone, or `from ≤ to` within RANGE_DAYS. */
export const rangeOk = (from: string, to: string) => !from || !to || (span(from, to) >= 0 && span(from, to) <= RANGE_DAYS);

export const VisitQuerySchema = z.object({
  vendorId: z.uuid().optional(),
  status: z.enum(STATUSES).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  cursor: z.string().max(200).optional(),
}).refine((q) => rangeOk(q.from ?? '', q.to ?? ''), { path: ['to'], message: 'range' });
export type VisitQuery = z.output<typeof VisitQuerySchema>;
