import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  FEED_SELLERS,
  type FeedSellers,
} from '../domain/ports/feed-sellers.port';

/**
 * Who may do what in the feed (feed.md §4.4, §4.5): the one place the seller, member and
 * ban checks live. `assertNotBanned` guards only the writes that show content to others
 * (apply, create/edit/renew/resume a listing, create/edit a buy request, respond, open a
 * chat); pausing, deleting, closing and every read stay open to a banned user (K-11).
 * Moderation (#150) fills it with `users.feed_banned` (FEED_BANNED).
 */
@Injectable()
export class FeedEligibility {
  constructor(
    @Inject(FEED_SELLERS)
    private readonly sellers: Pick<FeedSellers, 'isSeller'>,
  ) {}

  /** Posting or managing listings, and responding to buy requests. */
  async assertSeller(userId: string): Promise<void> {
    if (!(await this.sellers.isSeller(userId)))
      throw new AppError(ErrorCode.FEED_SELLER_REQUIRED);
  }

  /** The writes that show content to others (K-11). Every user passes until #150 adds the ban. */
  assertNotBanned(userId: string): Promise<void> {
    void userId;
    return Promise.resolve();
  }

  /** Posting a buy request or opening a chat on a listing: every signed-in customer passes until #150 adds the ban. */
  assertMember(userId: string): Promise<void> {
    void userId;
    return Promise.resolve();
  }
}
