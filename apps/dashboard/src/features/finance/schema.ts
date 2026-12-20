import { z } from 'zod';
import { BALANCE_STATUSES, PAYOUT_STATUSES, type MarkPaid } from './types';

// What the finance routes accept, checked before the API is called (the API checks again).
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const cursor = z.string().min(1).optional();
export const RangeSchema = z.object({ from: day, to: day });
export const EntriesQuerySchema = z.object({ from: day.optional(), to: day.optional(), cursor });
export const BalancesQuerySchema = z.object({ status: z.enum(BALANCE_STATUSES).optional(), cursor });
export const PayoutsQuerySchema = z.object({ status: z.enum(PAYOUT_STATUSES).optional(), vendorId: z.uuid().optional(), cursor });
export const SalesQuerySchema = RangeSchema.extend({ groupBy: z.enum(['day', 'vendor']).default('day') });
export const VendorPayoutsQuerySchema = z.object({ cursor });

export const MarkPaidSchema = z.object({
  transferRef: z.string().trim().min(3).max(100),
  paidAt: z.iso.datetime({ offset: true }).refine((s) => Date.parse(s) <= Date.now() + 60_000, 'notFuture'),
}) satisfies z.ZodType<MarkPaid, unknown>;
