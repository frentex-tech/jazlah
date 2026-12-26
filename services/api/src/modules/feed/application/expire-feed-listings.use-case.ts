import { Inject, Injectable } from '@nestjs/common';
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

/**
 * The `feed-expiry` job's listing half (feed.md §7; runs whatever the flag): `active` and
 * `paused` listings past `expiresAt` become `expired`, a batch of 200 per transaction
 * (FOR UPDATE SKIP LOCKED) until a batch comes back short, and each that was `active`
 * gets `feed_listing_expired` in the same transaction (the outbox key makes a repeat
 * send nothing). Returns how many it expired.
 */
@Injectable()
export class ExpireFeedListingsUseCase {
  constructor(
    @Inject(FEED_LISTINGS)
    private readonly listings: Pick<FeedListingRepository, 'expireDue'>,
    @Inject(FEED_NOTICES)
    private readonly notices: Pick<FeedNotices, 'listingExpired'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<number> {
    const now = this.clock.now();
    let expired = 0;
    for (;;) {
      const batch = await this.transactions.run(async () => {
        const rows = await this.listings.expireDue(
          now,
          FEED_LISTING_EXPIRY_BATCH,
        );
        for (const { wasActive, ...notice } of rows) {
          if (wasActive) await this.notices.listingExpired(notice);
        }
        return rows.length;
      });
      expired += batch;
      if (batch < FEED_LISTING_EXPIRY_BATCH) return expired;
    }
  }
}
