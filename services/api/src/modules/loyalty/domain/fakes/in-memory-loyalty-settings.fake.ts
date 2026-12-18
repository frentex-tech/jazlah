import { DEFAULT_LOYALTY_SETTINGS } from '../default-loyalty-settings.constants';
import type { LoyaltySettings } from '../loyalty-settings.type';
import type { LoyaltySettingsRepository } from '../ports/loyalty-settings.repository.port';

/** LoyaltySettingsRepository in memory (unit tests only), starting from the defaults. */
export class InMemoryLoyaltySettings implements LoyaltySettingsRepository {
  constructor(public settings: LoyaltySettings = DEFAULT_LOYALTY_SETTINGS) {}

  get(): Promise<LoyaltySettings> {
    return Promise.resolve(this.settings);
  }

  readonly id = '00000000-0000-4000-8000-00000000105e';

  save(settings: LoyaltySettings): Promise<string> {
    this.settings = settings;
    return Promise.resolve(this.id);
  }
}
