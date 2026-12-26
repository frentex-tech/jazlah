import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { FeedListingCounts } from '../domain/feed-listing-counts.type';
import type { FeedSellerApplication } from '../domain/feed-seller-application.type';
import type { FeedSellerStatus } from '../domain/feed-seller-status.type';
import {
  FEED_SELLER_APPLICATIONS,
  type FeedSellerApplicationsRepository,
} from '../domain/ports/feed-seller-applications.repository.port';
import {
  FEED_SELLER_LISTING_COUNTS,
  type FeedSellerListingCounts,
} from '../domain/ports/feed-seller-listing-counts.port';
import {
  FEED_SELLERS,
  type FeedSellers,
} from '../domain/ports/feed-sellers.port';
import {
  FEED_SETTINGS,
  type FeedSettingsRepository,
} from '../domain/ports/feed-settings.repository.port';
import type { FeedSellerMe } from './feed-seller-me.type';

const NO_LISTINGS: FeedListingCounts = {
  active: 0,
  paused: 0,
  expired: 0,
  removed: 0,
};

/**
 * The caller's seller status, latest application, «إعلاناتي» tab counts and listing cap
 * (feed.md §4.3). `approved` follows `users.is_feed_seller`; otherwise the latest
 * application decides (`pending`, `rejected`, else `none`). A feed ban
 * reads `banned` over all of them (moderation.md §5.2).
 */
@Injectable()
export class GetMyFeedSellerStatusUseCase {
  constructor(
    @Inject(FEED_SELLERS)
    private readonly sellers: Pick<FeedSellers, 'isSeller' | 'isBanned'>,
    @Inject(FEED_SELLER_APPLICATIONS)
    private readonly applications: Pick<
      FeedSellerApplicationsRepository,
      'latestOf'
    >,
    @Inject(FEED_SELLER_LISTING_COUNTS)
    private readonly counts: FeedSellerListingCounts,
    @Inject(FEED_SETTINGS)
    private readonly settings: Pick<FeedSettingsRepository, 'get'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(userId: string): Promise<FeedSellerMe> {
    const [isSeller, feedBanned, application, settings] = await Promise.all([
      this.sellers.isSeller(userId),
      this.sellers.isBanned(userId),
      this.applications.latestOf(userId),
      this.settings.get(),
    ]);
    return {
      sellerStatus: feedBanned ? 'banned' : statusOf(isSeller, application),
      feedBanned,
      isSeller,
      application,
      listingCounts: isSeller
        ? await this.counts.countsOf(userId, this.clock.now())
        : NO_LISTINGS,
      maxActiveListings: settings.maxActiveListings,
    };
  }
}

function statusOf(
  isSeller: boolean,
  latest: FeedSellerApplication | null,
): FeedSellerStatus {
  if (isSeller) return 'approved';
  if (latest?.status === 'pending' || latest?.status === 'rejected')
    return latest.status;
  return 'none';
}
