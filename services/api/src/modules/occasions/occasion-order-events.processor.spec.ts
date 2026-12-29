import type { Job } from 'bullmq';
import { FollowOccasionOrderUseCase } from './application/follow-occasion-order.use-case';
import { occasionTestKit } from './application/occasion-test-kit.fake';
import { OccasionOrderEventsProcessor } from './occasion-order-events.processor';

it('follows the order through the use case once when the job runs twice, and refuses a malformed payload', async () => {
  const outcomes = new Set<string>();
  const kit = occasionTestKit({
    runOnce: async <T>(op: string, key: string, work: () => Promise<T>) => {
      // replays as `IdempotencyRunner` does: a repeated key does no work
      if (outcomes.has(`${op}:${key}`)) return undefined as T;
      outcomes.add(`${op}:${key}`);
      return work();
    },
  });
  const useCase = new FollowOccasionOrderUseCase(
    kit.requests,
    kit.bookings,
    kit.transactions,
    kit.idempotency,
    kit.clock,
    kit.orders,
    kit.linkedAnimals,
  );
  const request = await kit.seed({
    status: 'deposit_paid',
    orderId: 'order-1',
  });
  kit.bookings.booked.set('2027-01-14', 2);
  const processor = new OccasionOrderEventsProcessor(useCase);
  const job = {
    name: 'follow-order',
    data: {
      orderId: '9d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10',
      from: 'confirmed',
      to: 'cancelled',
      actorType: 'system',
    },
  } as Job;
  kit.requests.requests = kit.requests.requests.map((r) =>
    r.id === request.id
      ? { ...r, orderId: '9d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10' }
      : r,
  );
  await processor.process(job);
  await processor.process(job);
  const stored = await kit.requests.findForAdmin(request.id);
  expect(stored).toMatchObject({ status: 'cancelled', cancelledBy: 'system' });
  expect(kit.bookings.booked.get('2027-01-14')).toBe(0);
  await expect(
    processor.process({ name: 'follow-order', data: { orderId: 'x' } } as Job),
  ).rejects.toThrow();
});
