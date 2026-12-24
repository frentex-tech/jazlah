import type { Job } from 'bullmq';
import { adminOccasionTestKit } from './application/admin-occasion-test-kit.fake';
import { SendOccasionRemindersUseCase } from './application/send-occasion-reminders.use-case';
import { OccasionRemindersProcessor } from './occasion-reminders.processor';

it('sends the d1 reminder of a scheduled request when the job runs', async () => {
  const kit = adminOccasionTestKit();
  const request = await kit.requests.save(
    { ...(await kit.open(2)), status: 'scheduled' },
    [],
  );
  kit.clock.set(new Date('2027-01-13T06:00:00.000Z'));
  const processor = new OccasionRemindersProcessor(
    new SendOccasionRemindersUseCase(
      kit.requests,
      kit.notices,
      kit.transactions,
      kit.clock,
    ),
  );
  await processor.process({ name: 'reminders' } as Job);
  expect(kit.notices.sent).toEqual([
    { kind: 'occasion_reminder_d1', requestId: request.id },
  ]);
});
