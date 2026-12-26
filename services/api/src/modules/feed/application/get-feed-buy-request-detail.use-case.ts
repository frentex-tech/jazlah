import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  USER_BLOCK_READER,
  type UserBlockReader,
} from '@common/conversation-context/user-block-reader.port';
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
import {
  FEED_SELLERS,
  type FeedSellers,
} from '../domain/ports/feed-sellers.port';
import type { FeedBuyRequestDetailView } from './feed-buy-request-detail-view.type';
import { loadFeedBuyRequestView } from './load-feed-buy-request-view';

const NOT_BLOCKED = { blockedByMe: false, blockedMe: false };

/**
 * A signed-in customer reads one request (feed.md §3.6, §4.2): the public rule, except
 * that the owner reads theirs in any status (`isMine`). `canRespond` = an approved
 * seller not banned from the feed (respond answers FEED_BANNED), not the owner, the
 * request open, and no block either way (chat's `UserBlockReader`, both flags false
 * without it).
 */
@Injectable()
export class GetFeedBuyRequestDetailUseCase {
  constructor(
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<FeedBuyRequestRepository, 'findById'>,
    @Inject(FEED_FIRST_NAMES) private readonly names: FeedFirstNames,
    @Inject(FEED_SELLERS)
    private readonly sellers: Pick<FeedSellers, 'isSeller' | 'isBanned'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Optional()
    @Inject(USER_BLOCK_READER)
    private readonly blocks: UserBlockReader | null = null,
  ) {}

  async execute(id: string, userId: string): Promise<FeedBuyRequestDetailView> {
    const now = this.clock.now();
    const found = await this.requests.findById(id);
    const isMine = found?.requesterId === userId;
    const request =
      isMine && found !== null ? found : assertVisibleBuyRequest(found, now);
    const view = await loadFeedBuyRequestView(this.names, request, now);
    const blocks =
      isMine || this.blocks === null
        ? NOT_BLOCKED
        : await this.blocks.between(userId, request.requesterId);
    const canRespond =
      !isMine &&
      view.status === 'open' &&
      !blocks.blockedByMe &&
      !blocks.blockedMe &&
      (await this.sellers.isSeller(userId)) &&
      !(await this.sellers.isBanned(userId));
    return { ...view, isMine, canRespond, ...blocks };
  }
}
