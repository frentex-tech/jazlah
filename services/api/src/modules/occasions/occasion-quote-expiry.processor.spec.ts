import type { Job } from 'bullmq';
import { adminOccasionTestKit } from './application/admin-occasion-test-kit.fake';
import { ExpireOccasionQuotesUseCase } from './application/expire-occasion-quotes.use-case';
import { OccasionQuoteExpiryProcessor } from './occasion-quote-expiry.processor';

it('expires a quote that ran out once when the job runs twice', async () => {
  const kit = adminOccasionTestKit();
  const request = await kit.open(2);
  kit.clock.set(new Date('2027-01-06T09:00:00.000Z'));
  const processor = new OccasionQuoteExpiryProcessor(
    new ExpireOccasionQuotesUseCase(
      kit.requests,
      kit.notices,
      kit.transactions,
      kit.clock,
      kit.orders,
      kit.desk,
      kit.bookings,
      kit.idempotency,
      kit.linkedAnimals,
    ),
  );
  await processor.process({ name: 'expire-quotes' } as Job);
  await processor.process({ name: 'expire-quotes' } as Job);
  const stored = await kit.requests.findForAdmin(request.id);
  expect(stored?.status).toBe('expired');
  expect(stored?.events.filter((e) => e.kind === 'expired')).toHaveLength(1);
  expect(kit.notices.sent).toHaveLength(1);
});
