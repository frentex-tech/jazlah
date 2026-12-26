import type { FeedBuyRequestSort } from '../domain/feed-buy-request-sort.type';
import type { FeedLocation } from '../domain/feed-location.type';

/** The public board's query (feed.md §4.1), validated by the DTO. */
export interface BrowseFeedBuyRequestsQuery {
  typeId: string | null;
  city: string | null;
  near: FeedLocation | null;
  sort: FeedBuyRequestSort;
  cursor: string | undefined;
  limit: number;
}
