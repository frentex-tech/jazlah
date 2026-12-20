import type { Job } from 'bullmq';
import { RatingRequestsProcessor } from './rating-requests.processor';
import type { RatingRequestsService } from './rating-requests.service';

// That a second sweep sends nothing again is proven end to end (test/ratings.e2e-spec.ts).
it('runs the rating request sweep on each job', async () => {
  const sendDue = jest.fn().mockResolvedValue(undefined);
  const processor = new RatingRequestsProcessor({
    sendDue,
  } as unknown as RatingRequestsService);
  await processor.process({ name: 'send-rating-requests' } as Job);
  expect(sendDue).toHaveBeenCalledTimes(1);
});
