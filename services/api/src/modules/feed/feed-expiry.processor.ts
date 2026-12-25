import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { ExpireFeedBuyRequestsUseCase } from './application/expire-feed-buy-requests.use-case';
import { ExpireFeedListingsUseCase } from './application/expire-feed-listings.use-case';

/** Expires the feed listings and buy requests past `expiresAt` (conditional updates, so a retry is harmless). */
@Processor(QUEUE_NAMES.feedExpiry)
export class FeedExpiryProcessor extends JobProcessor {
  constructor(
    private readonly listings: ExpireFeedListingsUseCase,
    private readonly requests: ExpireFeedBuyRequestsUseCase,
  ) {
    super();
  }

  protected async handle(): Promise<void> {
    await this.listings.execute();
    await this.requests.execute();
  }
}
