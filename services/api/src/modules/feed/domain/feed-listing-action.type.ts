import type { FEED_LISTING_ACTIONS } from './feed-listing-actions.constants';

/** An owner action on a listing (feed.md §2.2). */
export type FeedListingAction = (typeof FEED_LISTING_ACTIONS)[number];
