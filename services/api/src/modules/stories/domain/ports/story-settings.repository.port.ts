import type { StorySettings } from '../story-settings.type';

export const STORY_SETTINGS = Symbol('STORY_SETTINGS');

/** The stories rules (table `story_settings`, one row). */
export interface StorySettingsRepository {
  /** The saved rules, or `DEFAULT_STORY_SETTINGS` before any are saved. */
  get(): Promise<StorySettings>;
  /** Saves the rules; the row's id, for the audit. */
  save(settings: StorySettings): Promise<string>;
}
