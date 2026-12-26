import type { FeedListingCounts } from '../domain/feed-listing-counts.type';
import type { FeedSellerApplication } from '../domain/feed-seller-application.type';
import type { FeedSellerStatus } from '../domain/feed-seller-status.type';

/** The caller's feed seller state (feed.md §4.3 `GET /customer/feed/me`). */
export interface FeedSellerMe {
  sellerStatus: FeedSellerStatus;
  /** The latest application, or null. */
  application: FeedSellerApplication | null;
  /** All zeros for a user who isn't a seller. */
  listingCounts: FeedListingCounts;
  maxActiveListings: number;
}
