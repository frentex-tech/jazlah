import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { AdminFeedBuyRequest } from '../admin-feed-buy-request.type';
import type { AdminFeedBuyRequestCounts } from '../admin-feed-buy-request-counts.type';
import type { AdminFeedBuyRequestFilter } from '../admin-feed-buy-request-filter.type';
import type { AdminFeedListing } from '../admin-feed-listing.type';
import type { AdminFeedListingCounts } from '../admin-feed-listing-counts.type';
import type { AdminFeedListingFilter } from '../admin-feed-listing-filter.type';
import type { FeedPostRef } from '../feed-post-ref.type';

export const FEED_POST_ADMIN_QUERIES = Symbol(
  'MODERATION_FEED_POST_ADMIN_QUERIES',
);

/** The admin read models of listings and buy requests (contract §5.3), implemented on the feed module's exports. */
export interface FeedPostAdminQueries {
  /** Newest first; never `deleted`. */
  listListings(
    filter: AdminFeedListingFilter,
    page: PageRequest,
  ): Promise<Page<AdminFeedListing>>;

  /** Whatever the filters. */
  countListings(): Promise<AdminFeedListingCounts>;

  /** Null for none and for a `deleted` listing. */
  findListing(id: string): Promise<AdminFeedListing | null>;

  /** Newest first. */
  listBuyRequests(
    filter: AdminFeedBuyRequestFilter,
    page: PageRequest,
  ): Promise<Page<AdminFeedBuyRequest>>;

  /** Whatever the filters. */
  countBuyRequests(): Promise<AdminFeedBuyRequestCounts>;

  findBuyRequest(id: string): Promise<AdminFeedBuyRequest | null>;

  /**
   * The listings and buy requests whose free-text city is exactly `city`, for the reports
   * list's `city` filter (contract §5.4).
   */
  postsInCity(city: string): Promise<readonly FeedPostRef[]>;
}
