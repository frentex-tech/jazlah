import type { FeedPost } from '../feed-post.type';
import type { FeedPostRef } from '../feed-post-ref.type';
import type { FeedPostRemoval } from '../feed-post-removal.type';
import type { FeedPosts } from '../ports/feed-posts.port';

/**
 * FeedPosts in memory (unit tests only). Visible: an `active` listing or an `open` request
 * whose owner isn't in `hiddenOwners`. `expired` holds the posts whose `expiresAt` has
 * passed, so a restore lands on `expired`; `removals` records each removal.
 */
export class InMemoryFeedPosts implements FeedPosts {
  posts: FeedPost[] = [];
  locks: string[] = [];
  removals: FeedPostRemoval[] = [];
  readonly expired = new Set<string>();
  readonly hiddenOwners = new Set<string>();

  add(post: Omit<FeedPost, 'titleEn'>): FeedPost {
    const stored = { ...post, titleEn: post.title };
    this.posts.push(stored);
    return stored;
  }

  find(ref: FeedPostRef): Promise<FeedPost | null> {
    return Promise.resolve(
      this.posts.find((p) => p.type === ref.type && p.id === ref.id) ?? null,
    );
  }

  async isVisibleTo(ref: FeedPostRef): Promise<boolean> {
    const post = await this.find(ref);
    return (
      post !== null &&
      ['active', 'open'].includes(post.status) &&
      !this.hiddenOwners.has(post.ownerId)
    );
  }

  lockForWrite(ref: FeedPostRef): Promise<FeedPost | null> {
    this.locks.push(ref.id);
    return this.find(ref);
  }

  remove(ref: FeedPostRef, removal: FeedPostRemoval): Promise<FeedPost> {
    this.removals.push(removal);
    return Promise.resolve(this.put(ref, 'removed'));
  }

  restore(ref: FeedPostRef): Promise<FeedPost> {
    const back = ref.type === 'feed_listing' ? 'active' : 'open';
    return Promise.resolve(
      this.put(ref, this.expired.has(ref.id) ? 'expired' : back),
    );
  }

  private put(ref: FeedPostRef, status: string): FeedPost {
    const post = this.posts.find((p) => p.type === ref.type && p.id === ref.id);
    if (post === undefined) throw new Error(`Unknown post ${ref.id}`);
    const stored = { ...post, status };
    this.posts = this.posts.map((p) => (p === post ? stored : p));
    return stored;
  }
}
