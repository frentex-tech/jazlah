import { Injectable } from '@nestjs/common';
import { FeedPostsForModeration } from '@modules/feed';
import type { FeedPost } from '../domain/feed-post.type';
import type { FeedPostRef } from '../domain/feed-post-ref.type';
import type { FeedPostRemoval } from '../domain/feed-post-removal.type';
import type { FeedPosts } from '../domain/ports/feed-posts.port';

/** `FeedPosts` on feed's exported `FeedPostsForModeration` (feed never imports moderation). */
@Injectable()
export class FeedExportFeedPosts implements FeedPosts {
  constructor(private readonly feed: FeedPostsForModeration) {}

  find(ref: FeedPostRef): Promise<FeedPost | null> {
    return this.feed.find(ref);
  }
  isVisibleTo(ref: FeedPostRef, viewerId: string): Promise<boolean> {
    return this.feed.isVisibleTo(ref, viewerId);
  }
  lockForWrite(ref: FeedPostRef): Promise<FeedPost | null> {
    return this.feed.lockForWrite(ref);
  }
  remove(ref: FeedPostRef, removal: FeedPostRemoval): Promise<FeedPost> {
    return this.feed.remove(ref, removal);
  }
  restore(ref: FeedPostRef, at: Date): Promise<FeedPost> {
    return this.feed.restore(ref, at);
  }
}
