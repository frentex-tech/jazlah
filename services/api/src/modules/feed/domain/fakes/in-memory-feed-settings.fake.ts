import { DEFAULT_FEED_SETTINGS } from '../default-feed-settings.constants';
import type { FeedSettings } from '../feed-settings.type';
import type { FeedSettingsRepository } from '../ports/feed-settings.repository.port';

/** FeedSettingsRepository in memory (unit tests only). */
export class InMemoryFeedSettings implements FeedSettingsRepository {
  readonly id = '00000000-0000-4000-8000-00000000fe01';

  constructor(public settings: FeedSettings = DEFAULT_FEED_SETTINGS) {}

  get(): Promise<FeedSettings> {
    return Promise.resolve(this.settings);
  }

  replace(settings: FeedSettings): Promise<string> {
    this.settings = settings;
    return Promise.resolve(this.id);
  }
}
