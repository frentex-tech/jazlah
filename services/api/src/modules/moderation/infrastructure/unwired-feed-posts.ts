import { Injectable } from '@nestjs/common';
import type { FeedPosts } from '../domain/ports/feed-posts.port';
import { unwired } from './unwired';

/** TEMP (#150 draft): stands in for feed's export until #149 pushes it; removed before the PR is ready. */
@Injectable()
export class UnwiredFeedPosts implements FeedPosts {
  find(): Promise<never> {
    return unwired();
  }

  isVisibleTo(): Promise<never> {
    return unwired();
  }

  lockForWrite(): Promise<never> {
    return unwired();
  }

  remove(): Promise<never> {
    return unwired();
  }

  restore(): Promise<never> {
    return unwired();
  }
}
