import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { feedBuyRequestTitles } from '../domain/feed-buy-request-titles';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import {
  FEED_BUY_REQUESTS,
  type FeedBuyRequestRepository,
} from '../domain/ports/feed-buy-request.repository.port';
import {
  FEED_NOTICES,
  type FeedNotices,
} from '../domain/ports/feed-notices.port';

/**
 * A seller's response to a buy request, recorded once (feed.md §4.5): the pair's row
 * and, only when the row is new, `responsesCount` + 1 and the
 * `feed_buy_request_responded` notice, in one transaction. Respond and a buy-request
 * conversation opened through chat both come here, so neither path skips it. The notice
 * carries the seller's conversation so the push opens it (#998).
 */
@Injectable()
export class RecordFeedBuyRequestResponse {
  constructor(
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<FeedBuyRequestRepository, 'recordResponse'>,
    @Inject(FEED_NOTICES) private readonly notices: FeedNotices,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async record(
    request: FeedBuyRequest,
    sellerId: string,
    conversationId: string,
  ): Promise<void> {
    await this.transactions.run(async () => {
      const added = await this.requests.recordResponse(
        request.id,
        sellerId,
        this.clock.now(),
      );
      if (added) {
        await this.notices.buyRequestResponded(
          {
            requestId: request.id,
            requesterId: request.requesterId,
            conversationId,
            ...feedBuyRequestTitles(request),
          },
          sellerId,
        );
      }
    });
  }
}
