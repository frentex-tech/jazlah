import type { FeedPostRef } from '../feed-post-ref.type';
import type { FeedPostRemoval } from '../feed-post-removal.type';

export const FEED_POST_REMOVALS = Symbol('FEED_POST_REMOVALS');

/** The admin's remove and restore writes on `feed_listings` and `feed_buy_requests`, in the caller's transaction (the row already locked). */
export interface FeedPostRemovals {
  /** `status = removed` and the `removed_*` columns. */
  remove(ref: FeedPostRef, removal: FeedPostRemoval): Promise<void>;
  /** A removed listing back to `status`, the `removed_*` columns cleared. */
  restoreListing(id: string, status: 'active' | 'expired'): Promise<void>;
  /** A removed request back to `status`, the `removed_*` columns cleared. */
  restoreBuyRequest(id: string, status: 'open' | 'expired'): Promise<void>;
}
