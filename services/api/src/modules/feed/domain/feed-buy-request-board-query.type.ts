import type { FeedLocation } from './feed-location.type';
import type { FeedBuyRequestSort } from './feed-buy-request-sort.type';

/** One page of the public board (feed.md §4.1): open, not expired, filtered. */
export interface FeedBuyRequestBoardQuery {
  typeId: string | null;
  city: string | null;
  /** Required by `nearest`; gives `distanceM` on each row. */
  near: FeedLocation | null;
  sort: FeedBuyRequestSort;
  /**
   * The last row of the previous page, or null: `newest` sorts by `createdAt` (an ISO
   * time here), `nearest` by metres from `near` (FEED_NO_DISTANCE for a request without a
   * location, which sort last).
   */
  after: { sortValue: string | number; id: string } | null;
  limit: number;
  /** Users whose posts stay out (those a signed-in viewer blocked, #998); none when absent. */
  hiddenUserIds?: readonly string[];
}
