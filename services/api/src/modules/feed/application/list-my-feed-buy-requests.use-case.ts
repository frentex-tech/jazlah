import { Inject, Injectable } from '@nestjs/common';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { FeedBuyRequestStatus } from '../domain/feed-buy-request-status.type';
import {
  FEED_BUY_REQUESTS,
  type FeedBuyRequestRepository,
} from '../domain/ports/feed-buy-request.repository.port';
import {
  FEED_FIRST_NAMES,
  type FeedFirstNames,
} from '../domain/ports/feed-first-names.port';
import { loadFeedBuyRequestViews } from './load-feed-buy-request-views';
import type { MyFeedBuyRequestPageView } from './my-feed-buy-request-page-view.type';

/** «طلباتي» (feed.md §4.5): the caller's requests, newest first, optionally of one status as of now (D-7). */
@Injectable()
export class ListMyFeedBuyRequestsUseCase {
  constructor(
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<
      FeedBuyRequestRepository,
      'listForRequester'
    >,
    @Inject(FEED_FIRST_NAMES) private readonly names: FeedFirstNames,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    userId: string,
    status: FeedBuyRequestStatus | null,
    page: PageRequest,
  ): Promise<MyFeedBuyRequestPageView> {
    const now = this.clock.now();
    const found = await this.requests.listForRequester(
      userId,
      status,
      page,
      now,
    );
    return {
      items: await loadFeedBuyRequestViews(this.names, found.items, now),
      nextCursor: found.nextCursor,
    };
  }
}
