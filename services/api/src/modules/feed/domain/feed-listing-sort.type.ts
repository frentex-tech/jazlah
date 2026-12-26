import type { FEED_LISTING_SORTS } from './feed-listing-sorts.constants';

/** An order of the public listings (feed.md §4.1). */
export type FeedListingSort = (typeof FEED_LISTING_SORTS)[number];
