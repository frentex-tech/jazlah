import type { LoyaltyTier } from './loyalty-tier.type';

/** Where a customer stands: their tier, the next one and the points still needed for it (both null at the top). */
export type LoyaltyTierStatus = Readonly<{
  current: LoyaltyTier;
  nextTier: LoyaltyTier | null;
  pointsToNext: number | null;
}>;
