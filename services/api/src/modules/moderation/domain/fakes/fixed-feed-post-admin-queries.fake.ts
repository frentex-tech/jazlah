import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { AdminFeedBuyRequest } from '../admin-feed-buy-request.type';
import type { AdminFeedBuyRequestCounts } from '../admin-feed-buy-request-counts.type';
import type { AdminFeedBuyRequestFilter } from '../admin-feed-buy-request-filter.type';
import type { AdminFeedListing } from '../admin-feed-listing.type';
import type { AdminFeedListingCounts } from '../admin-feed-listing-counts.type';
import type { AdminFeedListingFilter } from '../admin-feed-listing-filter.type';
import type { FeedPostRef } from '../feed-post-ref.type';
import type { FeedPostAdminQueries } from '../ports/feed-post-admin-queries.port';

/**
 * FeedPostAdminQueries over fixed rows (unit tests only). The lists honour `ids` and
 * `statuses` only; the counts are given; `cities` maps a city to its posts.
 */
export class FixedFeedPostAdminQueries implements FeedPostAdminQueries {
  listings: AdminFeedListing[] = [];
  buyRequests: AdminFeedBuyRequest[] = [];
  listingCounts: AdminFeedListingCounts = {
    published: 0,
    removedOrBanned: 0,
    active: 0,
    paused: 0,
    expired: 0,
    removed: 0,
  };
  buyRequestCounts: AdminFeedBuyRequestCounts = {
    open: 0,
    closed: 0,
    expired: 0,
    removed: 0,
  };
  readonly cities = new Map<string, readonly FeedPostRef[]>();
  readonly filters: unknown[] = [];

  listListings(
    filter: AdminFeedListingFilter,
    page: PageRequest,
  ): Promise<Page<AdminFeedListing>> {
    this.filters.push(filter);
    return Promise.resolve(
      keysetPage(
        this.listings.filter((l) => matches(filter, l)),
        page,
      ),
    );
  }

  countListings(): Promise<AdminFeedListingCounts> {
    return Promise.resolve(this.listingCounts);
  }

  findListing(id: string): Promise<AdminFeedListing | null> {
    return Promise.resolve(this.listings.find((l) => l.id === id) ?? null);
  }

  listBuyRequests(
    filter: AdminFeedBuyRequestFilter,
    page: PageRequest,
  ): Promise<Page<AdminFeedBuyRequest>> {
    this.filters.push(filter);
    return Promise.resolve(
      keysetPage(
        this.buyRequests.filter((r) => matches(filter, r)),
        page,
      ),
    );
  }

  countBuyRequests(): Promise<AdminFeedBuyRequestCounts> {
    return Promise.resolve(this.buyRequestCounts);
  }

  findBuyRequest(id: string): Promise<AdminFeedBuyRequest | null> {
    return Promise.resolve(this.buyRequests.find((r) => r.id === id) ?? null);
  }

  postsInCity(city: string): Promise<readonly FeedPostRef[]> {
    return Promise.resolve(this.cities.get(city) ?? []);
  }
}

function matches(
  filter: Readonly<{ ids?: readonly string[]; statuses?: readonly string[] }>,
  row: Readonly<{ id: string; status: string }>,
): boolean {
  return (
    (filter.ids === undefined || filter.ids.includes(row.id)) &&
    (filter.statuses === undefined || filter.statuses.includes(row.status))
  );
}
