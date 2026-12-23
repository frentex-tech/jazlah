import { DEFAULT_OCCASION_SETTINGS } from '../default-occasion-settings.constants';
import type { OccasionSettings } from '../occasion-settings.type';
import type { OccasionSettingsRepository } from '../ports/occasion-settings.repository.port';

/** OccasionSettingsRepository in memory (unit tests only). */
export class InMemoryOccasionSettings implements OccasionSettingsRepository {
  readonly id = '00000000-0000-4000-8000-00000000cc01';

  constructor(public settings: OccasionSettings = DEFAULT_OCCASION_SETTINGS) {}

  get(): Promise<OccasionSettings> {
    return Promise.resolve(this.settings);
  }

  replace(settings: OccasionSettings): Promise<string> {
    this.settings = settings;
    return Promise.resolve(this.id);
  }
}
