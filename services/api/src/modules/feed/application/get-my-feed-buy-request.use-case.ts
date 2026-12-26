import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  FEED_BUY_REQUESTS,
  type FeedBuyRequestRepository,
} from '../domain/ports/feed-buy-request.repository.port';
import {
  FEED_FIRST_NAMES,
  type FeedFirstNames,
} from '../domain/ports/feed-first-names.port';
import {
  FEED_SELLERS,
  type FeedSellers,
} from '../domain/ports/feed-sellers.port';
import { assertMyFeedBuyRequest } from './assert-my-feed-buy-request';
import { loadFeedBuyRequestView } from './load-feed-buy-request-view';
import type { MyFeedBuyRequestView } from './my-feed-buy-request-view.type';
import { toMyFeedBuyRequestView } from './to-my-feed-buy-request-view';

/** The owner reads one of their requests, any status (feed.md §4.5); another's is NOT_FOUND. */
@Injectable()
export class GetMyFeedBuyRequestUseCase {
  constructor(
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<FeedBuyRequestRepository, 'findById'>,
    @Inject(FEED_FIRST_NAMES) private readonly names: FeedFirstNames,
    @Inject(FEED_SELLERS)
    private readonly sellers: Pick<FeedSellers, 'isBanned'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(id: string, userId: string): Promise<MyFeedBuyRequestView> {
    const request = assertMyFeedBuyRequest(
      await this.requests.findById(id),
      userId,
    );
    const [view, banned] = await Promise.all([
      loadFeedBuyRequestView(this.names, request, this.clock.now()),
      this.sellers.isBanned(userId),
    ]);
    return toMyFeedBuyRequestView(view, banned);
  }
}
