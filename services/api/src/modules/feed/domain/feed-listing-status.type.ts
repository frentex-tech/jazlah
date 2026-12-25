import type { FEED_LISTING_STATUSES } from './feed-listing-statuses.constants';

/** A listing's status (feed.md §2.2). */
export type FeedListingStatus = (typeof FEED_LISTING_STATUSES)[number];
