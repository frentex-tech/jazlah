import type { LoyaltySettings } from '../domain/loyalty-settings.type';

/** The rules an admin sends; those an older dashboard may leave out are optional and keep their stored value. */
export type LoyaltySettingsChanges = Omit<
  LoyaltySettings,
  'charityContributionPoints' | 'goldTierPoints' | 'platinumTierPoints'
> &
  Partial<
    Pick<
      LoyaltySettings,
      'charityContributionPoints' | 'goldTierPoints' | 'platinumTierPoints'
    >
  >;
