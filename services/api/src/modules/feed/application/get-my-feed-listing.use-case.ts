import { Inject, Injectable } from '@nestjs/common';
import {
  FEED_LISTINGS,
  type FeedListingRepository,
} from '../domain/ports/feed-listing.repository.port';
import { assertMyFeedListing } from './assert-my-feed-listing';
import { FeedEligibility } from './feed-eligibility';
import { FeedListingViews } from './feed-listing-views';
import type { MyFeedListingView } from './my-feed-listing-view.type';

/** `GET /customer/feed/my/listings/:id` (feed.md §4.4): the seller's own listing in any status, `deleted` included; NOT_FOUND for another user's. */
@Injectable()
export class GetMyFeedListingUseCase {
  constructor(
    @Inject(FeedEligibility)
    private readonly eligibility: Pick<FeedEligibility, 'assertSeller'>,
    @Inject(FEED_LISTINGS)
    private readonly listings: Pick<FeedListingRepository, 'findById'>,
    @Inject(FeedListingViews)
    private readonly views: Pick<FeedListingViews, 'mineOne'>,
  ) {}

  async execute(userId: string, id: string): Promise<MyFeedListingView> {
    await this.eligibility.assertSeller(userId);
    return this.views.mineOne(
      assertMyFeedListing(await this.listings.findById(id), userId),
    );
  }
}
