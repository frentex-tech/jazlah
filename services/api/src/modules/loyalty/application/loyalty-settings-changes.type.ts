import type { LoyaltySettings } from '../domain/loyalty-settings.type';

/**
 * The rules an admin sends on the settings route: `charityContributionPoints` is optional
 * (older dashboards leave it out) and the tier thresholds have their own route; both keep
 * their stored value.
 */
export type LoyaltySettingsChanges = Omit<
  LoyaltySettings,
  'charityContributionPoints' | 'goldTierPoints' | 'platinumTierPoints'
> &
  Partial<Pick<LoyaltySettings, 'charityContributionPoints'>>;
