import type { Job } from 'bullmq';
import type { NotifyExpiringFeedListingsUseCase } from './application/notify-expiring-feed-listings.use-case';
import { FeedExpiringSoonProcessor } from './feed-expiring-soon.processor';

it('sends the expiring-soon notices, once when the job runs twice', async () => {
  const due = ['listing-1'];
  const sent: string[] = [];
  const notify = {
    execute: () => {
      const batch = due.splice(0);
      sent.push(...batch);
      return Promise.resolve(batch.length);
    },
  };
  const processor = new FeedExpiringSoonProcessor(
    notify as unknown as NotifyExpiringFeedListingsUseCase,
  );
  await processor.process({ name: 'expiring-soon' } as Job);
  await processor.process({ name: 'expiring-soon' } as Job);
  expect(sent).toEqual(['listing-1']);
});
