import type { FeedListingCounts } from '../feed-listing-counts.type';
import type { FeedSellerListingCounts } from '../ports/feed-seller-listing-counts.port';

/** FeedSellerListingCounts in memory (unit tests only): listings by seller, read as of `now` (D-7). */
export class InMemoryFeedSellerListingCounts implements FeedSellerListingCounts {
  listings: { sellerId: string; status: string; expiresAt: Date }[] = [];

  countsOf(sellerId: string, now: Date): Promise<FeedListingCounts> {
    const counts: FeedListingCounts = {
      active: 0,
      paused: 0,
      expired: 0,
      removed: 0,
    };
    for (const listing of this.listings) {
      if (listing.sellerId !== sellerId) continue;
      const status =
        (listing.status === 'active' || listing.status === 'paused') &&
        listing.expiresAt <= now
          ? 'expired'
          : listing.status;
      if (status in counts) counts[status as keyof FeedListingCounts] += 1;
    }
    return Promise.resolve(counts);
  }
}
