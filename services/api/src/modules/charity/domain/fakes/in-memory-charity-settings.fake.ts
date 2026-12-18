import type { CharitySettings } from '../charity-settings.type';
import { DEFAULT_CHARITY_SETTINGS } from '../default-charity-settings.constants';
import type { CharitySettingsRepository } from '../ports/charity-settings.repository.port';

/** CharitySettingsRepository in memory (unit tests only). */
export class InMemoryCharitySettings implements CharitySettingsRepository {
  constructor(public settings: CharitySettings = DEFAULT_CHARITY_SETTINGS) {}

  get(): Promise<CharitySettings> {
    return Promise.resolve(this.settings);
  }

  readonly id = '00000000-0000-4000-8000-0000000c4a71';

  save(settings: CharitySettings): Promise<string> {
    this.settings = settings;
    return Promise.resolve(this.id);
  }
}
