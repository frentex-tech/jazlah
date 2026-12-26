import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  USER_BLOCK_READER,
  type UserBlockReader,
} from '@common/conversation-context/user-block-reader.port';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { feedListingHiddenReason } from '../domain/feed-listing-hidden-reason';
import { feedListingStatusAsOf } from '../domain/feed-listing-status-as-of';
import type { FeedLocation } from '../domain/feed-location.type';
import {
  FEED_LISTINGS,
  type FeedListingRepository,
} from '../domain/ports/feed-listing.repository.port';
import {
  FEED_USER_PHONES,
  type FeedUserPhones,
} from '../domain/ports/feed-user-phones.port';
import type { FeedListingDetailView } from './feed-listing-detail-view.type';
import { FeedListingViewCounter } from './feed-listing-view-counter';
import { FeedListingViews } from './feed-listing-views';
import {
  FEED_SELLERS,
  type FeedSellers,
} from '../domain/ports/feed-sellers.port';

const NOT_BLOCKED = { blockedByMe: false, blockedMe: false } as const;

/**
 * `GET /customer/feed/listings/:id` (feed.md §3.3, §4.2): the public rule (a live listing,
 * else FEED_LISTING_NOT_FOUND with `details.reason`; a disabled seller's listing has
 * `reason: null`, O-6), except that the owner reads it in
 * any status but `deleted`. Adds the seller's phone, `isMine`, the block flags (chat's
 * UserBlockReader; false without it) and `canChat` (false for a viewer banned from the
 * feed, whom opening a chat refuses with FEED_BANNED). Others' reads count a view.
 */
@Injectable()
export class GetFeedListingDetailUseCase {
  constructor(
    @Inject(FEED_LISTINGS)
    private readonly listings: Pick<
      FeedListingRepository,
      'findById' | 'distanceTo'
    >,
    @Inject(FEED_USER_PHONES)
    private readonly phones: FeedUserPhones,
    @Inject(FeedListingViews)
    private readonly views: Pick<FeedListingViews, 'one'>,
    @Inject(FeedListingViewCounter)
    private readonly counter: Pick<FeedListingViewCounter, 'count'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(FEED_SELLERS)
    private readonly sellers: Pick<FeedSellers, 'isBanned'>,
    @Optional()
    @Inject(USER_BLOCK_READER)
    private readonly blocks?: UserBlockReader,
  ) {}

  async execute(
    viewerId: string,
    id: string,
    near?: FeedLocation,
  ): Promise<FeedListingDetailView> {
    const listing = await this.listings.findById(id);
    const status =
      listing === null
        ? null
        : feedListingStatusAsOf(listing, this.clock.now());
    const isMine = listing?.sellerId === viewerId;
    if (
      listing === null ||
      (isMine
        ? status === 'deleted'
        : status !== 'active' || !listing.seller.active)
    ) {
      throw new AppError(ErrorCode.FEED_LISTING_NOT_FOUND, {
        details: {
          // The owner only misses a deleted listing, so their reason stays the status.
          reason: feedListingHiddenReason(
            status,
            isMine ? undefined : listing?.seller,
          ),
        },
      });
    }
    const [view, sellerPhone, blocks, banned] = await Promise.all([
      near === undefined
        ? this.views.one(listing)
        : this.listings
            .distanceTo(id, near)
            .then((meters) => this.views.one(listing, meters)),
      this.phones.phoneOf(listing.sellerId),
      isMine || this.blocks === undefined
        ? NOT_BLOCKED
        : this.blocks.between(viewerId, listing.sellerId),
      !isMine && this.sellers.isBanned(viewerId),
    ]);
    if (!isMine) this.counter.count(id);
    return {
      ...view,
      sellerPhone,
      isMine,
      canChat:
        !isMine &&
        view.status === 'active' &&
        !banned &&
        !blocks.blockedByMe &&
        !blocks.blockedMe,
      ...blocks,
    };
  }
}
