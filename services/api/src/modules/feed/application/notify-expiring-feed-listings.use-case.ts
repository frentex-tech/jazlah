import { Inject, Injectable } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { FEED_LISTING_EXPIRY_BATCH } from '../domain/feed-listing-expiry-batch.constants';
import {
  FEED_LISTINGS,
  type FeedListingRepository,
} from '../domain/ports/feed-listing.repository.port';
import {
  FEED_NOTICES,
  type FeedNotices,
} from '../domain/ports/feed-notices.port';
import {
  FEED_SETTINGS,
  type FeedSettingsRepository,
} from '../domain/ports/feed-settings.repository.port';

/**
 * The `feed-expiring-soon` job (feed.md §7): `active` listings with
 * `expiresAt − expiringSoonHours ≤ now < expiresAt` not yet warned for this `expiresAt`
 * get `expiring_notice_for = expires_at` and `feed_listing_expiring` in one transaction,
 * 200 at a time. A renew moves `expiresAt`, so the listing is warned again. Returns how
 * many it warned. While the `feed` flag is off it claims nothing (the notice would be
 * dropped), so a listing still in its window is warned once the flag is turned on.
 */
@Injectable()
export class NotifyExpiringFeedListingsUseCase {
  constructor(
    @Inject(FEED_LISTINGS)
    private readonly listings: Pick<FeedListingRepository, 'claimExpiringSoon'>,
    @Inject(FEED_NOTICES)
    private readonly notices: Pick<FeedNotices, 'listingExpiring'>,
    @Inject(FEED_SETTINGS)
    private readonly settings: Pick<FeedSettingsRepository, 'get'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
  ) {}

  async execute(): Promise<number> {
    if (!(await this.flags.isEnabled('feed'))) return 0;
    const now = this.clock.now();
    const { expiringSoonHours } = await this.settings.get();
    let warned = 0;
    for (;;) {
      const batch = await this.transactions.run(async () => {
        const due = await this.listings.claimExpiringSoon(
          now,
          expiringSoonHours,
          FEED_LISTING_EXPIRY_BATCH,
        );
        for (const listing of due) await this.notices.listingExpiring(listing);
        return due.length;
      });
      warned += batch;
      if (batch < FEED_LISTING_EXPIRY_BATCH) return warned;
    }
  }
}
