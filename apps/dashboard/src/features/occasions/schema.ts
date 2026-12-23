import { z } from 'zod';
import { PRODUCTS_MAX, QUOTE, REASON, SETTINGS, STATUSES, windowsError } from './types';
import type { OccasionSettings, QuoteBody, RejectBody } from './types';

// The queries and bodies the occasions routes accept: QuoteOccasionDto, ReasonDto and UpdateOccasionSettingsDto with
// the ranges their descriptions and the contract give (§5.2, §9). Route files may export only their handlers.
export const OccasionQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  q: z.string().trim().min(1).max(100).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  balanceOverdue: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  cursor: z.string().max(200).optional(),
});
const amount = z.int().min(QUOTE.min).max(QUOTE.max);
export const QuoteSchema = z.object({
  carcassUnitHalalas: amount.min(1),
  servicesHalalas: amount,
  deliveryHalalas: amount,
  note: z.string().trim().max(QUOTE.note).optional(),
}) satisfies z.ZodType<QuoteBody>;
export const RejectSchema = z.object({ reason: z.string().trim().min(REASON.min).max(REASON.max) }) satisfies z.ZodType<RejectBody>;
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
}) satisfies z.ZodType<OccasionSettings>;
export type OccasionQuery = z.output<typeof OccasionQuerySchema>;
