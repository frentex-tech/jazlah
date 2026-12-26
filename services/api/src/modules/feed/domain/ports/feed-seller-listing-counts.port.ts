import type { FeedListingCounts } from '../feed-listing-counts.type';

export const FEED_SELLER_LISTING_COUNTS = Symbol('FEED_SELLER_LISTING_COUNTS');

/** A seller's listings per tab, `deleted` left out. */
export interface FeedSellerListingCounts {
  /** An `active` or `paused` listing whose `expiresAt` ≤ `now` counts as `expired` (D-7). */
  countsOf(sellerId: string, now: Date): Promise<FeedListingCounts>;
}
