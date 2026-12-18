import type { CharitySettings } from './charity-settings.type';

/** The rules until an admin saves others (listed under "Defaults" in the pull request). */
export const DEFAULT_CHARITY_SETTINGS: CharitySettings = {
  autoOpenNext: true,
  nextAnimal: 'camel',
  nextTotalShares: 7,
  nextPriceHalalasPerShare: 120_000,
  maxSharesPerContribution: 7,
};
