import { Inject, Injectable } from '@nestjs/common';
import type { ConversationContextPreview } from '@common/conversation-context/conversation-context.port';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { buyRequestStatusAt } from '../domain/feed-buy-request.state-machine';
import {
  FEED_BUY_REQUESTS,
  type FeedBuyRequestRepository,
} from '../domain/ports/feed-buy-request.repository.port';
import type { FeedContextSource } from './feed-context-source.port';
import { FeedEligibility } from './feed-eligibility';
import { RecordFeedBuyRequestResponse } from './record-feed-buy-request-response';
import { toFeedBuyRequestPreview } from './to-feed-buy-request-preview';

/**
 * Buy requests as chat contexts (feed.md §4.6, `FEED_BUY_REQUEST_CONTEXTS`). A new
 * conversation needs an approved seller (FEED_SELLER_REQUIRED) and an open request:
 * closed or expired is FEED_BUY_REQUEST_CLOSED with the status; removed, unknown, or of
 * a disabled or deleted requester (O-6) is FEED_BUY_REQUEST_NOT_FOUND. A banned caller is
 * refused (K-11). The other participant is the requester; chat refuses the
 * requester's own (CONVERSATION_SELF). Once chat has created the seller's conversation,
 * `opened` records the response as respond does (count + notice, once per seller), so
 * opening through chat cannot skip it.
 */
@Injectable()
export class FeedBuyRequestContexts implements FeedContextSource {
  constructor(
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<
      FeedBuyRequestRepository,
      'findById' | 'findMany'
    >,
    @Inject(FeedEligibility)
    private readonly eligibility: Pick<
      FeedEligibility,
      'assertSeller' | 'assertNotBanned'
    >,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(RecordFeedBuyRequestResponse)
    private readonly responses: Pick<RecordFeedBuyRequestResponse, 'record'>,
  ) {}

  async opened(
    contextId: string,
    callerId: string,
    conversationId: string,
  ): Promise<void> {
    const request = await this.requests.findById(contextId);
    if (request !== null)
      await this.responses.record(request, callerId, conversationId);
  }

  async open(
    contextId: string,
    callerId: string,
  ): Promise<{
    counterpartUserId: string;
    preview: ConversationContextPreview;
  }> {
    // FEED_BANNED before FEED_SELLER_REQUIRED (moderation.md §5.5).
    await this.eligibility.assertNotBanned(callerId);
    const now = this.clock.now();
    const request = await this.requests.findById(contextId);
    const status =
      request === null || !request.requesterActive
        ? null
        : buyRequestStatusAt(request, now);
    if (request === null || status === null || status === 'removed') {
      throw new AppError(ErrorCode.FEED_BUY_REQUEST_NOT_FOUND, {
        details: { reason: status },
      });
    }
    // After NOT_FOUND: the board is public, so an unknown id is 404 for anyone (K-10).
    await this.eligibility.assertSeller(callerId);
    if (status !== 'open') {
      throw new AppError(ErrorCode.FEED_BUY_REQUEST_CLOSED, {
        details: { status },
      });
    }
    return {
      counterpartUserId: request.requesterId,
      preview: toFeedBuyRequestPreview(request, now),
    };
  }

  async previews(
    contextIds: readonly string[],
  ): Promise<Map<string, ConversationContextPreview>> {
    if (contextIds.length === 0) return new Map();
    const now = this.clock.now();
    const found = await this.requests.findMany(contextIds);
    return new Map(
      found.map((request) => [
        request.id,
        toFeedBuyRequestPreview(request, now),
      ]),
    );
  }
}
