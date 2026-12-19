import { DEFAULT_STORY_SETTINGS } from '../default-story-settings.constants';
import type { StorySettingsRepository } from '../ports/story-settings.repository.port';
import type { StorySettings } from '../story-settings.type';

/** StorySettingsRepository in memory (unit tests only), starting at the defaults. */
export class InMemoryStorySettings implements StorySettingsRepository {
  current: StorySettings = DEFAULT_STORY_SETTINGS;

  get(): Promise<StorySettings> {
    return Promise.resolve(this.current);
  }

  save(settings: StorySettings): Promise<string> {
    this.current = settings;
    return Promise.resolve('story-settings-1');
  }
}
