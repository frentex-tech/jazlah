import type { Job } from 'bullmq';
import { adminOccasionTestKit } from './application/admin-occasion-test-kit.fake';
import { NotifyOccasionBalanceDueUseCase } from './application/notify-occasion-balance-due.use-case';
import { OccasionBalanceDueProcessor } from './occasion-balance-due.processor';

it('marks an unpaid balance overdue once when the job runs twice', async () => {
  const kit = adminOccasionTestKit();
  const dueAt = new Date('2027-01-12T21:00:00.000Z');
  const request = await kit.requests.save(
    { ...(await kit.open(2)), status: 'deposit_paid', balanceDueAt: dueAt },
    [],
  );
  kit.clock.set(dueAt);
  const processor = new OccasionBalanceDueProcessor(
    new NotifyOccasionBalanceDueUseCase(
      kit.requests,
      kit.notices,
      kit.transactions,
      kit.clock,
    ),
  );
  await processor.process({ name: 'balance-due' } as Job);
  await processor.process({ name: 'balance-due' } as Job);
  const stored = await kit.requests.findForAdmin(request.id);
  expect(
    stored?.events.filter((e) => e.kind === 'balance_overdue'),
  ).toHaveLength(1);
  expect(kit.notices.sent).toEqual([
    { kind: 'occasion_balance_overdue', requestId: request.id },
  ]);
});
