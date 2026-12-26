import { Inject, Injectable } from '@nestjs/common';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { FeedListingStatus } from '../domain/feed-listing-status.type';
import {
  FEED_LISTINGS,
  type FeedListingRepository,
} from '../domain/ports/feed-listing.repository.port';
import { FeedEligibility } from './feed-eligibility';
import { FeedListingViews } from './feed-listing-views';
import type { MyFeedListingPage } from './my-feed-listing-page.type';

/** `GET /customer/feed/my/listings` (feed.md §4.4): the seller's listings, newest first, by status as of now; every one but `deleted` without a status. */
@Injectable()
export class ListMyFeedListingsUseCase {
  constructor(
    @Inject(FeedEligibility)
    private readonly eligibility: Pick<FeedEligibility, 'assertSeller'>,
    @Inject(FEED_LISTINGS)
    private readonly listings: Pick<FeedListingRepository, 'listMine'>,
    @Inject(FeedListingViews)
    private readonly views: Pick<FeedListingViews, 'mine'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    userId: string,
    status: Exclude<FeedListingStatus, 'deleted'> | undefined,
    page: PageRequest,
  ): Promise<MyFeedListingPage> {
    await this.eligibility.assertSeller(userId);
    const found = await this.listings.listMine(
      userId,
      status,
      page,
      this.clock.now(),
    );
    return {
      items: await this.views.mine(found.items),
      nextCursor: toNextCursor(found),
    };
  }
}
