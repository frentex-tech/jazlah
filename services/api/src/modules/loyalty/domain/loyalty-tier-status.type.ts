import type { LoyaltyTier } from './loyalty-tier.type';

/** Where a customer stands: their tier, the points earned in the tier window, the next tier, its threshold and the points still needed for it (null at the top). */
export type LoyaltyTierStatus = Readonly<{
  current: LoyaltyTier;
  nextTier: LoyaltyTier | null;
  pointsToNext: number | null;
  earnedPoints12m: number;
  nextThreshold: number | null;
}>;
