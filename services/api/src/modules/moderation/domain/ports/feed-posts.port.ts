import type { FeedPost } from '../feed-post.type';
import type { FeedPostRef } from '../feed-post-ref.type';
import type { FeedPostRemoval } from '../feed-post-removal.type';

export const FEED_POSTS = Symbol('MODERATION_FEED_POSTS');

/**
 * Listings and buy requests as moderation reads and changes them, implemented on the feed
 * module's exports (moderation never touches feed tables). Writes run inside the caller's
 * transaction; take `lockForWrite` first. Lock order: the post, then reports.
 */
export interface FeedPosts {
  /** The post in any status (`deleted` included); null when no such row exists. */
  find(ref: FeedPostRef): Promise<FeedPost | null>;

  /**
   * Whether `viewerId` may see the post as feed's signed-in detail decides (in browse:
   * an active listing or an open request, the owner not banned). The reported-post check of
   * `POST /v1/customer/reports` (contract §2, §5.1).
   */
  isVisibleTo(ref: FeedPostRef, viewerId: string): Promise<boolean>;

  /** The post with its row locked (`SELECT … FOR UPDATE`) for the rest of the transaction; null for none. */
  lockForWrite(ref: FeedPostRef): Promise<FeedPost | null>;

  /**
   * Sets a locked post to `removed` with the `removed_*` columns (contract §5.3), through
   * feed's state machine; the caller has checked it isn't `removed` or `deleted`. The post
   * as stored.
   */
  remove(ref: FeedPostRef, removal: FeedPostRemoval): Promise<FeedPost>;

  /**
   * Restores a locked `removed` post (contract §5.3): a listing to `active` (also one
   * paused before) and a buy request to `open` when `expiresAt > at`, else `expired`; the
   * `removed_*` columns cleared; no `maxActiveListings` check. The post as stored.
   */
  restore(ref: FeedPostRef, at: Date): Promise<FeedPost>;
}
