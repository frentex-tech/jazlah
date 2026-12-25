import { Injectable } from '@nestjs/common';
import type { FeedPostAdminQueries } from '../domain/ports/feed-post-admin-queries.port';
import { unwired } from './unwired';

/** TEMP (#150 draft): stands in for feed's export until #149 pushes it; removed before the PR is ready. */
@Injectable()
export class UnwiredFeedPostAdminQueries implements FeedPostAdminQueries {
  listListings(): Promise<never> {
    return unwired();
  }

  countListings(): Promise<never> {
    return unwired();
  }

  findListing(): Promise<never> {
    return unwired();
  }

  listBuyRequests(): Promise<never> {
    return unwired();
  }

  countBuyRequests(): Promise<never> {
    return unwired();
  }

  findBuyRequest(): Promise<never> {
    return unwired();
  }

  postsInCity(): Promise<never> {
    return unwired();
  }
}
