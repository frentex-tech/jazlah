import type { Job } from 'bullmq';
import type { ExpireFeedBuyRequestsUseCase } from './application/expire-feed-buy-requests.use-case';
import type { ExpireFeedListingsUseCase } from './application/expire-feed-listings.use-case';
import { FeedExpiryProcessor } from './feed-expiry.processor';

/** A use case that expires what is due once: a second run finds nothing left. */
function expiring(due: string[]) {
  const expired: string[] = [];
  return {
    expired,
    execute: () => {
      const batch = due.splice(0);
      expired.push(...batch);
      return Promise.resolve(batch.length);
    },
  };
}

it('expires the listings and the buy requests, once when the job runs twice', async () => {
  const listings = expiring(['listing-1', 'listing-2']);
  const requests = expiring(['request-1']);
  const processor = new FeedExpiryProcessor(
    listings as unknown as ExpireFeedListingsUseCase,
    requests as unknown as ExpireFeedBuyRequestsUseCase,
  );
  await processor.process({ name: 'expire' } as Job);
  await processor.process({ name: 'expire' } as Job);
  expect(listings.expired).toEqual(['listing-1', 'listing-2']);
  expect(requests.expired).toEqual(['request-1']);
});
