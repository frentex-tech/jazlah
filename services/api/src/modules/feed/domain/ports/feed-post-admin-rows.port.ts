import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { AdminFeedBuyRequestFilter } from '../admin-feed-buy-request-filter.type';
import type { AdminFeedListingFilter } from '../admin-feed-listing-filter.type';
import type { FeedPostAdminRow } from '../feed-post-admin-row.type';
import type { FeedPostRef } from '../feed-post-ref.type';

export const FEED_POST_ADMIN_ROWS = Symbol('FEED_POST_ADMIN_ROWS');

/** The admin lists' queries on `feed_listings` and `feed_buy_requests` (moderation.md §5.3); statuses as of `now` (D-7). */
export interface FeedPostAdminRows {
  /** Newest first; never `deleted`. `q` also matches the seller's business name. */
  listings(
    filter: AdminFeedListingFilter,
    page: PageRequest,
    now: Date,
  ): Promise<Page<FeedPostAdminRow>>;
  /** Newest first; `q` matches the notes, or the owner is one of `qOwnerIds`. */
  buyRequests(
    filter: AdminFeedBuyRequestFilter,
    qOwnerIds: readonly string[],
    page: PageRequest,
    now: Date,
  ): Promise<Page<FeedPostAdminRow>>;
  /** Listings (not `deleted`) per status as of `now`. */
  listingCounts(now: Date): Promise<ReadonlyMap<string, number>>;
  /** Listings (not `deleted`) removed or of a feed-banned seller. */
  removedOrBannedCount(): Promise<number>;
  /** Buy requests per status as of `now`. */
  buyRequestCounts(now: Date): Promise<ReadonlyMap<string, number>>;
  /** Every listing and buy request whose city is exactly `city`, any status. */
  postsInCity(city: string): Promise<FeedPostRef[]>;
}
