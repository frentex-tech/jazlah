import type { LoyaltySettings } from './loyalty-settings.type';

/** The rules until an admin saves others (listed under "Defaults" in the pull request). */
export const DEFAULT_LOYALTY_SETTINGS: LoyaltySettings = {
  pointsPerRiyal: 1,
  halalasPerPoint: 1,
  minimumRedeemPoints: 500,
  maxRedeemPercent: 50,
  expiryDays: 365,
  storyPublishedPoints: 50,
  ratingPoints: 20,
  referralPoints: 100,
  charityContributionPoints: 20,
  goldTierPoints: 5_000,
  platinumTierPoints: 15_000,
};
