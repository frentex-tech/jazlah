import type { FeedSettings } from './feed-settings.type';

/** The values the migration seeds (feed.md §6), used until the singleton row is read. */
export const DEFAULT_FEED_SETTINGS: FeedSettings = {
  listingDays: 30,
  expiringSoonHours: 48,
  buyRequestDays: 14,
  maxActiveListings: 20,
};
