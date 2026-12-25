import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { assertVisibleBuyRequest } from '../domain/assert-visible-buy-request';
import {
  FEED_BUY_REQUESTS,
  type FeedBuyRequestRepository,
} from '../domain/ports/feed-buy-request.repository.port';
import {
  FEED_FIRST_NAMES,
  type FeedFirstNames,
} from '../domain/ports/feed-first-names.port';
import type { FeedBuyRequestView } from './feed-buy-request-view.type';
import { loadFeedBuyRequestView } from './load-feed-buy-request-view';

/** A guest reads one request (feed.md §4.1): only an open one that is not expired, else FEED_BUY_REQUEST_NOT_FOUND with the reason. */
@Injectable()
export class GetPublicFeedBuyRequestUseCase {
  constructor(
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<FeedBuyRequestRepository, 'findById'>,
    @Inject(FEED_FIRST_NAMES) private readonly names: FeedFirstNames,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(id: string): Promise<FeedBuyRequestView> {
    const now = this.clock.now();
    const request = assertVisibleBuyRequest(
      await this.requests.findById(id),
      now,
    );
    return loadFeedBuyRequestView(this.names, request, now);
  }
}
