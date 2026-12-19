import type { LoyaltySettings } from './loyalty-settings.type';
import type { LoyaltyTierStatus } from './loyalty-tier-status.type';
import type { LoyaltyTier } from './loyalty-tier.type';

/** The tier `earnedPoints` reach under the admin's thresholds (silver from 0). */
export function loyaltyTierOf(
  earnedPoints: number,
  settings: Pick<LoyaltySettings, 'goldTierPoints' | 'platinumTierPoints'>,
): LoyaltyTierStatus {
  const thresholds: readonly [LoyaltyTier, number][] = [
    ['gold', settings.goldTierPoints],
    ['platinum', settings.platinumTierPoints],
  ];
  const next = thresholds.find(([, points]) => earnedPoints < points);
  if (next === undefined)
    return { current: 'platinum', nextTier: null, pointsToNext: null };
  const reached = thresholds.filter(([, points]) => earnedPoints >= points);
  return {
    current: reached.at(-1)?.[0] ?? 'silver',
    nextTier: next[0],
    pointsToNext: next[1] - earnedPoints,
  };
}
