import { Inject, Injectable } from '@nestjs/common';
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
import { FeedListingViewCounter } from './feed-listing-view-counter';
import type { FeedListingView } from './feed-listing-view.type';
import { FeedListingViews } from './feed-listing-views';

/**
 * `GET /public/feed/listings/:id` (feed.md §4.1): a live listing only (`active`, not
 * expired, its seller's account on); anything else is FEED_LISTING_NOT_FOUND with
 * `details.reason` (`expired`, `paused`, `removed`, `deleted`, or null for an unknown id
 * or a disabled seller, O-6). Each answer counts a view.
 */
@Injectable()
export class GetPublicFeedListingUseCase {
  constructor(
    @Inject(FEED_LISTINGS)
    private readonly listings: Pick<
      FeedListingRepository,
      'findById' | 'distanceTo'
    >,
    @Inject(FeedListingViews)
    private readonly views: Pick<FeedListingViews, 'one'>,
    @Inject(FeedListingViewCounter)
    private readonly counter: Pick<FeedListingViewCounter, 'count'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(id: string, near?: FeedLocation): Promise<FeedListingView> {
    const listing = await this.listings.findById(id);
    const status =
      listing === null
        ? null
        : feedListingStatusAsOf(listing, this.clock.now());
    if (listing === null || status !== 'active' || !listing.seller.active) {
      throw new AppError(ErrorCode.FEED_LISTING_NOT_FOUND, {
        details: {
          reason: feedListingHiddenReason(status, listing?.seller.active),
        },
      });
    }
    const view = await this.views.one(
      listing,
      near === undefined ? null : await this.listings.distanceTo(id, near),
    );
    this.counter.count(id);
    return view;
  }
}
