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
  // Take-backs inside the window can pass its earns; the progress bar never goes below 0.
  const earnedPoints12m = Math.max(0, earnedPoints);
  const next = thresholds.find(([, points]) => earnedPoints < points);
  if (next === undefined)
    return {
      current: 'platinum',
      nextTier: null,
      pointsToNext: null,
      earnedPoints12m,
      nextThreshold: null,
    };
  const reached = thresholds.filter(([, points]) => earnedPoints >= points);
  return {
    current: reached.at(-1)?.[0] ?? 'silver',
    nextTier: next[0],
    pointsToNext: next[1] - earnedPoints,
    earnedPoints12m,
    nextThreshold: next[1],
  };
}
