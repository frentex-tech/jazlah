import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { AdminFeedBuyRequestFilter } from '../admin-feed-buy-request-filter.type';
import type { AdminFeedListingFilter } from '../admin-feed-listing-filter.type';
import type { FeedPostAdminRow } from '../feed-post-admin-row.type';
import type { FeedPostRef } from '../feed-post-ref.type';
import type { FeedPostAdminRows } from '../ports/feed-post-admin-rows.port';

/**
 * FeedPostAdminRows answering fixed rows in the given order (unit tests only): only
 * `ids` filters and `limit` cuts; the SQL filters are the e2e suite's. `qOwnerIds` records
 * the buy-request owner ids passed for `q`.
 */
export class FixedFeedPostAdminRows implements FeedPostAdminRows {
  readonly qOwnerIds: (readonly string[])[] = [];
  /** What `removedOrBannedCount` answers. */
  removedOrBanned = 0;

  constructor(
    private readonly listingRows: readonly FeedPostAdminRow[] = [],
    private readonly requestRows: readonly FeedPostAdminRow[] = [],
    private readonly counts: ReadonlyMap<string, number> = new Map(),
    private readonly city: readonly FeedPostRef[] = [],
  ) {}

  listings(
    filter: AdminFeedListingFilter,
    page: PageRequest,
  ): Promise<Page<FeedPostAdminRow>> {
    return Promise.resolve(pageOf(this.listingRows, filter.ids, page));
  }

  buyRequests(
    filter: AdminFeedBuyRequestFilter,
    qOwnerIds: readonly string[],
    page: PageRequest,
  ): Promise<Page<FeedPostAdminRow>> {
    this.qOwnerIds.push(qOwnerIds);
    return Promise.resolve(pageOf(this.requestRows, filter.ids, page));
  }

  listingCounts(): Promise<ReadonlyMap<string, number>> {
    return Promise.resolve(this.counts);
  }

  removedOrBannedCount(): Promise<number> {
    return Promise.resolve(this.removedOrBanned);
  }

  buyRequestCounts(): Promise<ReadonlyMap<string, number>> {
    return Promise.resolve(this.counts);
  }

  postsInCity(): Promise<FeedPostRef[]> {
    return Promise.resolve([...this.city]);
  }
}

function pageOf(
  rows: readonly FeedPostAdminRow[],
  ids: readonly string[] | undefined,
  page: PageRequest,
): Page<FeedPostAdminRow> {
  const kept = rows.filter((row) => ids === undefined || ids.includes(row.id));
  return { items: kept.slice(0, page.limit), nextCursor: null };
}
