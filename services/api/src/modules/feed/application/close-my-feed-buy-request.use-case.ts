import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  assertBuyRequestAction,
  buyRequestStatusAt,
} from '../domain/feed-buy-request.state-machine';
import {
  FEED_BUY_REQUESTS,
  type FeedBuyRequestRepository,
} from '../domain/ports/feed-buy-request.repository.port';
import {
  FEED_FIRST_NAMES,
  type FeedFirstNames,
} from '../domain/ports/feed-first-names.port';
import { assertMyFeedBuyRequest } from './assert-my-feed-buy-request';
import type { FeedBuyRequestView } from './feed-buy-request-view.type';
import { loadFeedBuyRequestView } from './load-feed-buy-request-view';

/**
 * The owner closes a request (feed.md §2.3): `open` → `closed`; closing a closed one
 * answers it unchanged; an expired or removed one is FEED_BUY_REQUEST_ACTION_NOT_ALLOWED.
 */
@Injectable()
export class CloseMyFeedBuyRequestUseCase {
  constructor(
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<
      FeedBuyRequestRepository,
      'lockById' | 'setStatus' | 'findById'
    >,
    @Inject(FEED_FIRST_NAMES) private readonly names: FeedFirstNames,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(id: string, userId: string): Promise<FeedBuyRequestView> {
    await this.transactions.run(async () => {
      const request = assertMyFeedBuyRequest(
        await this.requests.lockById(id),
        userId,
      );
      const status = buyRequestStatusAt(request, this.clock.now());
      if (assertBuyRequestAction(status, 'close')) {
        await this.requests.setStatus(id, 'closed');
      }
    });
    const request = assertMyFeedBuyRequest(
      await this.requests.findById(id),
      userId,
    );
    return loadFeedBuyRequestView(this.names, request, this.clock.now());
  }
}
