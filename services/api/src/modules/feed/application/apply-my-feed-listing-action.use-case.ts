import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { FeedListingAction } from '../domain/feed-listing-action.type';
import { planFeedListingAction } from '../domain/feed-listing.state-machine';
import { feedListingStatusAsOf } from '../domain/feed-listing-status-as-of';
import {
  FEED_LISTINGS,
  type FeedListingRepository,
} from '../domain/ports/feed-listing.repository.port';
import {
  FEED_SETTINGS,
  type FeedSettingsRepository,
} from '../domain/ports/feed-settings.repository.port';
import { addFeedListingDays } from './add-feed-listing-days';
import { assertFeedListingLimit } from './assert-feed-listing-limit';
import { assertMyFeedListing } from './assert-my-feed-listing';
import { FeedEligibility } from './feed-eligibility';
import { FeedListingViews } from './feed-listing-views';
import type { MyFeedListingView } from './my-feed-listing-view.type';

/**
 * The owner's status actions (feed.md §2.2): `pause`, `resume`, `renew` and `DELETE`, on
 * the listing's status as of now. A no-op row answers the listing unchanged; any other
 * missing row is FEED_LISTING_ACTION_NOT_ALLOWED. `resume`, and `renew` from `expired`,
 * check `maxActiveListings`; `renew` sets `expiresAt = now + listingDays`. One use case
 * for the four because they are one table: the action is the table's key, not a flag.
 */
@Injectable()
export class ApplyMyFeedListingActionUseCase {
  constructor(
    @Inject(FeedEligibility)
    private readonly eligibility: Pick<
      FeedEligibility,
      'assertSeller' | 'assertNotBanned'
    >,
    @Inject(FEED_LISTINGS)
    private readonly listings: Pick<
      FeedListingRepository,
      'lockForWrite' | 'lockSeller' | 'countLive' | 'update' | 'findById'
    >,
    @Inject(FEED_SETTINGS)
    private readonly settings: Pick<FeedSettingsRepository, 'get'>,
    @Inject(FeedListingViews)
    private readonly views: Pick<FeedListingViews, 'mineOne'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    userId: string,
    id: string,
    action: Exclude<FeedListingAction, 'edit'>,
  ): Promise<MyFeedListingView> {
    // K-11: a banned seller may still take content down (pause, delete), not put it up;
    // FEED_BANNED before FEED_SELLER_REQUIRED (moderation.md §5.5).
    if (action === 'resume' || action === 'renew') {
      await this.eligibility.assertNotBanned(userId);
    }
    await this.eligibility.assertSeller(userId);
    await this.transactions.run(async () => {
      const listing = assertMyFeedListing(
        await this.listings.lockForWrite(id),
        userId,
      );
      const now = this.clock.now();
      const plan = planFeedListingAction(
        feedListingStatusAsOf(listing, now),
        action,
      );
      if (plan.noop) return;
      const { listingDays, maxActiveListings } = await this.settings.get();
      if (plan.checksLimit) {
        await assertFeedListingLimit(
          this.listings,
          userId,
          maxActiveListings,
          now,
          id,
        );
      }
      await this.listings.update(id, {
        status: plan.to,
        ...(plan.renews
          ? { expiresAt: addFeedListingDays(now, listingDays) }
          : {}),
        ...(plan.to === 'deleted' ? { deletedAt: now } : {}),
      });
    });
    return this.views.mineOne(
      assertMyFeedListing(await this.listings.findById(id), userId),
    );
  }
}
