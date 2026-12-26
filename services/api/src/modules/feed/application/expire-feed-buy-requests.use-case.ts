import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { FEED_BUY_REQUEST_LIMITS } from '../domain/feed-buy-request-limits.constants';
import {
  FEED_BUY_REQUESTS,
  type FeedBuyRequestRepository,
} from '../domain/ports/feed-buy-request.repository.port';

/**
 * The `feed-expiry` job's buy-request half (feed.md §7; runs whatever the flag): up to
 * one batch of `open` requests past `expiresAt` become `expired`. No notice is sent. A
 * conditional update, so a repeat or a parallel run changes nothing twice. Returns how many.
 */
@Injectable()
export class ExpireFeedBuyRequestsUseCase {
  constructor(
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<FeedBuyRequestRepository, 'expireDue'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(): Promise<number> {
    return this.requests.expireDue(
      this.clock.now(),
      FEED_BUY_REQUEST_LIMITS.expiryBatch,
    );
  }
}
