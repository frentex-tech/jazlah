import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  FEED_LISTINGS,
  type FeedListingRepository,
} from '../domain/ports/feed-listing.repository.port';

/**
 * `viewsCount + 1` for a detail read (feed.md §3.4, §4.1): best-effort and approximate,
 * so it is not awaited and the answer never waits for it or fails with it.
 */
@Injectable()
export class FeedListingViewCounter {
  private readonly logger = new Logger(FeedListingViewCounter.name);

  constructor(
    @Inject(FEED_LISTINGS)
    private readonly listings: Pick<FeedListingRepository, 'addView'>,
  ) {}

  count(listingId: string): void {
    void this.listings.addView(listingId).catch((error: unknown) => {
      // The count is approximate by contract: a lost view is the whole effect of a failure.
      this.logger.warn({ listingId, error }, 'feed listing view not counted');
    });
  }
}
