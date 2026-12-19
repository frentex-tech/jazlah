import type { LoyaltySettings } from './loyalty-settings.type';

/** The points earned in the last 12 months that reach gold and platinum. */
export type LoyaltyTierThresholds = Pick<
  LoyaltySettings,
  'goldTierPoints' | 'platinumTierPoints'
>;
