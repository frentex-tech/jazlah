import { DEFAULT_LOYALTY_SETTINGS } from '../default-loyalty-settings.constants';
import type { LoyaltySettings } from '../loyalty-settings.type';
import type { LoyaltySettingsRepository } from '../ports/loyalty-settings.repository.port';

/** LoyaltySettingsRepository in memory (unit tests only), starting from the defaults. */
export class InMemoryLoyaltySettings implements LoyaltySettingsRepository {
  constructor(public settings: LoyaltySettings = DEFAULT_LOYALTY_SETTINGS) {}

  get(): Promise<LoyaltySettings> {
    return Promise.resolve(this.settings);
  }

  save(settings: LoyaltySettings): Promise<LoyaltySettings> {
    this.settings = settings;
    return Promise.resolve(settings);
  }
}
