import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  FEED_SELLERS,
  type FeedSellers,
} from '../domain/ports/feed-sellers.port';

/**
 * Who may do what in the feed (feed.md §4.4, §4.5): the one place the seller and member
 * checks live. Moderation (#150) adds the `feedBanned` check (FEED_BANNED) here, before
 * the seller check, so posting, answering and opening chats all honour a ban.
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

  /** Posting a buy request or opening a chat on a listing: every signed-in customer passes until #150 adds the ban. */
  assertMember(userId: string): Promise<void> {
    void userId;
    return Promise.resolve();
  }
}
