import { z } from 'zod';
import { PRODUCTS_MAX, QUOTE, REASON, SETTINGS, STATUSES, windowsError } from './types';

// The queries and bodies the occasions routes accept, with the contract's ranges (§5.2, §9). Route files may export only their handlers.
export const OccasionQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  q: z.string().trim().min(1).max(100).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  balanceOverdue: z.enum(['true', 'false']).optional(),
  cursor: z.string().max(200).optional(),
});
const amount = z.int().min(QUOTE.min).max(QUOTE.max);
export const QuoteSchema = z.object({
  carcassUnitHalalas: amount.min(1),
  servicesHalalas: amount,
  deliveryHalalas: amount,
  note: z.string().max(QUOTE.note).optional(),
});
export const RejectSchema = z.object({ reason: z.string().trim().min(REASON.min).max(REASON.max) });
const int = (k: keyof typeof SETTINGS) => z.int().min(SETTINGS[k][0]).max(SETTINGS[k][1]);
export const OccasionSettingsSchema = z.object({
  depositPct: int('depositPct'),
  reviewThresholdCarcasses: int('reviewThresholdCarcasses'),
  reviewThresholdHalalas: int('reviewThresholdHalalas'),
  balanceDueDaysBefore: int('balanceDueDaysBefore'),
  quoteValidityHours: int('quoteValidityHours'),
  carcassesPerDay: int('carcassesPerDay'),
  arrivalWindows: z.array(z.object({ start: z.string(), end: z.string() })).refine((w) => !windowsError(w), 'windows'),
  productIds: z.array(z.uuid()).max(PRODUCTS_MAX).refine((ids) => new Set(ids).size === ids.length, 'unique'),
});
export type OccasionQuery = z.infer<typeof OccasionQuerySchema>;
export type QuoteBody = z.infer<typeof QuoteSchema>;
export type RejectBody = z.infer<typeof RejectSchema>;
