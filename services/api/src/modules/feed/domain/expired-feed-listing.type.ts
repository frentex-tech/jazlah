import type { FeedListingNotice } from './ports/feed-notices.port';

/** A listing the expiry job moved to `expired`, and whether it was `active` (only those get `feed_listing_expired`). */
export type ExpiredFeedListing = FeedListingNotice & { wasActive: boolean };
