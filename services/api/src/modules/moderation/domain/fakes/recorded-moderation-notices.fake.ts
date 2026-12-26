import type { FeedPost } from '../feed-post.type';
import type { ModerationNotices } from '../ports/moderation-notices.port';

/** ModerationNotices that records what was sent, with its key's action id and recipient (unit tests only). */
export class RecordedModerationNotices implements ModerationNotices {
  readonly sent: Readonly<{ kind: string; actionId: string; to: string }>[] =
    [];

  sellerApproved(n: { actionId: string; userId: string }): Promise<void> {
    return this.record('feed_seller_approved', n.actionId, n.userId);
  }

  sellerRejected(n: { actionId: string; userId: string }): Promise<void> {
    return this.record('feed_seller_rejected', n.actionId, n.userId);
  }

  postRemoved(n: { actionId: string; post: FeedPost }): Promise<void> {
    return this.record('feed_listing_removed', n.actionId, n.post.ownerId);
  }

  postRestored(n: { actionId: string; post: FeedPost }): Promise<void> {
    return this.record('feed_listing_restored', n.actionId, n.post.ownerId);
  }

  warned(n: { actionId: string; userId: string }): Promise<void> {
    return this.record('feed_warning', n.actionId, n.userId);
  }

  banned(n: { actionId: string; userId: string }): Promise<void> {
    return this.record('feed_banned', n.actionId, n.userId);
  }

  unbanned(n: { actionId: string; userId: string }): Promise<void> {
    return this.record('feed_unbanned', n.actionId, n.userId);
  }

  private record(kind: string, actionId: string, to: string): Promise<void> {
    this.sent.push({ kind, actionId, to });
    return Promise.resolve();
  }
}
