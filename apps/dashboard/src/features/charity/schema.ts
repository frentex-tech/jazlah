import { z } from 'zod';
import { riyadhToday } from '@/lib/date';
import { ANIMALS, AREA, FAMILIES, PRICE, PROOF_MAX, PROOF_TYPES, SACRIFICE_STATUSES, SETTINGS, SHARES } from './types';

// The bodies and queries the charity routes accept (route files may export only their handlers).
export const SacrificeQuerySchema = z.object({ status: z.enum(SACRIFICE_STATUSES).optional(), cursor: z.string().max(200).optional() });
export const ContributionQuerySchema = z.object({ cursor: z.string().max(200).optional() });
export const NewSacrificeSchema = z.object({
  animal: z.enum(ANIMALS),
  totalShares: z.int().min(SHARES.min).max(SHARES.max),
  priceHalalasPerShare: z.int().min(PRICE.min).max(PRICE.max),
});
const area = z.string().trim().min(AREA.min).max(AREA.max);
export const ExecuteSchema = z.object({
  proofMediaIds: z.array(z.uuid()).min(1).max(PROOF_MAX),
  // A Riyadh day, not after today (the API's `notInFuture`).
  slaughteredAt: z.iso.date().refine((d) => d <= riyadhToday(), 'notInFuture').nullable().optional(),
  distributionArea: z.object({ ar: area, en: area }).nullable().optional(),
  familiesServed: z.int().min(FAMILIES.min).max(FAMILIES.max).nullable().optional(),
});
export const ReportQuerySchema = z.object({ from: z.iso.date(), to: z.iso.date() });
export const ProofUploadSchema = z.object({
  purpose: z.literal('charity.proof'),
  contentType: z.enum(PROOF_TYPES),
  fileName: z.string().max(255).optional(),
});
export const CharitySettingsSchema = z.object({
  autoOpenNext: z.boolean(),
  nextAnimal: z.enum(ANIMALS),
  nextTotalShares: z.int().min(SETTINGS.nextTotalShares[0]).max(SETTINGS.nextTotalShares[1]),
  nextPriceHalalasPerShare: z.int().min(SETTINGS.nextPriceHalalasPerShare[0]).max(SETTINGS.nextPriceHalalasPerShare[1]),
  maxSharesPerContribution: z.int().min(SETTINGS.maxSharesPerContribution[0]).max(SETTINGS.maxSharesPerContribution[1]),
});
