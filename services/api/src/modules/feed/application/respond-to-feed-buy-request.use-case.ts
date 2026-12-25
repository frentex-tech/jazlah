import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  CONVERSATION_OPENER,
  type ConversationOpener,
} from '@common/conversation-context/conversation-opener.port';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { assertVisibleBuyRequest } from '../domain/assert-visible-buy-request';
import { buyRequestStatusAt } from '../domain/feed-buy-request.state-machine';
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
import { FeedEligibility } from './feed-eligibility';

/** A new response's rules (feed.md §4.5 step 4): visible, open, and not the caller's own. */
function canRespondTo(
  found: FeedBuyRequest | null,
  sellerId: string,
  now: Date,
): FeedBuyRequest {
  const status =
    found === null || !found.requesterActive
      ? null
      : buyRequestStatusAt(found, now);
  if (status === 'closed' || status === 'expired') {
    throw new AppError(ErrorCode.FEED_BUY_REQUEST_CLOSED, {
      details: { status },
    });
  }
  const request = assertVisibleBuyRequest(found, now);
  // ASSUMPTION: CONVERSATION_SELF comes with chat (#155); until then feed refuses the own request with its own code.
  if (request.requesterId === sellerId) {
    throw new AppError(ErrorCode.FEED_BUY_REQUEST_ACTION_NOT_ALLOWED, {
      details: { status, action: 'respond' },
    });
  }
  return request;
}

/**
 * A seller answers a buy request, «أرسل عرضك» (feed.md §4.5): the `chat` flag
 * (FEATURE_DISABLED, `feature: chat`; the route checked `feed`), then the seller and ban
 * checks (K-11). A request whose requester is disabled or deleted is
 * FEED_BUY_REQUEST_NOT_FOUND (O-6). A seller who already responded gets their conversation whatever the request's status
 * (chat returns an existing pair). Otherwise the request must be visible (else
 * FEED_BUY_REQUEST_NOT_FOUND), open (else FEED_BUY_REQUEST_CLOSED with the status) and
 * not the caller's own. Then chat opens the conversation (NOT_FOUND while chat is not
 * built in), and feed records the pair once: only the first respond raises
 * `responsesCount` and writes the `feed_buy_request_responded` notice.
 */
@Injectable()
export class RespondToFeedBuyRequestUseCase {
  constructor(
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<
      FeedBuyRequestRepository,
      'findById' | 'hasResponded' | 'recordResponse'
    >,
    @Inject(FeedEligibility)
    private readonly eligibility: Pick<
      FeedEligibility,
      'assertSeller' | 'assertNotBanned'
    >,
    @Inject(FEED_NOTICES) private readonly notices: FeedNotices,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Optional()
    @Inject(CONVERSATION_OPENER)
    private readonly opener: ConversationOpener | null = null,
  ) {}

  async execute(requestId: string, sellerId: string): Promise<object> {
    if (!(await this.flags.isEnabled('chat'))) {
      throw new AppError(ErrorCode.FEATURE_DISABLED, {
        details: { feature: 'chat' },
      });
    }
    // FEED_BANNED before FEED_SELLER_REQUIRED (moderation.md §5.5).
    await this.eligibility.assertNotBanned(sellerId);
    await this.eligibility.assertSeller(sellerId);
    const now = this.clock.now();
    const found = await this.requests.findById(requestId);
    const request =
      found?.requesterActive === true &&
      (await this.requests.hasResponded(requestId, sellerId))
        ? found
        : canRespondTo(found, sellerId, now);
    if (this.opener === null) throw new AppError(ErrorCode.NOT_FOUND);
    const conversation = await this.opener.open({
      contextType: 'feed_buy_request',
      contextId: requestId,
      initiatorId: sellerId,
    });
    await this.transactions.run(async () => {
      const added = await this.requests.recordResponse(
        requestId,
        sellerId,
        this.clock.now(),
      );
      if (added) {
        await this.notices.buyRequestResponded(
          {
            requestId,
            requesterId: request.requesterId,
            ...feedBuyRequestTitles(request),
          },
          sellerId,
        );
      }
    });
    return conversation;
  }
}
