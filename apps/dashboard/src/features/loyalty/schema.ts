import { z } from 'zod';
import { RULES, TIER_BOUNDS } from './types';

// UpdateLoyaltySettingsDto as the route accepts it (route files may export only their handlers).
export const LoyaltySettingsSchema = z.object(
  Object.fromEntries(Object.entries(RULES).map(([k, [min, max]]) => [k, z.int().min(min).max(max)])) as { [K in keyof typeof RULES]: z.ZodInt },
);

// UpdateLoyaltyTiersDto: platinum above gold, as the API's `aboveGold`.
export const LoyaltyTiersSchema = z
  .object({ goldTierPoints: z.int().min(TIER_BOUNDS.goldTierPoints[0]).max(TIER_BOUNDS.goldTierPoints[1]), platinumTierPoints: z.int().min(TIER_BOUNDS.platinumTierPoints[0]).max(TIER_BOUNDS.platinumTierPoints[1]) })
  .refine((t) => t.platinumTierPoints > t.goldTierPoints, { path: ['platinumTierPoints'], message: 'aboveGold' });
