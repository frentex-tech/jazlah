import type { FeedSettings } from '../feed-settings.type';

export const FEED_SETTINGS = Symbol('FEED_SETTINGS');

/** The feed rules (the `feed_settings` singleton); the defaults until it exists. */
export interface FeedSettingsRepository {
  get(): Promise<FeedSettings>;
  /** Replaces the rules whole; the id of the settings row (what the audit log names). */
  replace(settings: FeedSettings): Promise<string>;
}
