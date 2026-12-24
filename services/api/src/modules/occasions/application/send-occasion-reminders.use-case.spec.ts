import type { OccasionRequest } from '../domain/occasion-request.type';
import { OutboxOccasionNotices } from '../infrastructure/outbox-occasion-notices';
import { adminOccasionTestKit } from './admin-occasion-test-kit.fake';
import { SendOccasionRemindersUseCase } from './send-occasion-reminders.use-case';

/** The real notices over an outbox that keeps one row per key, as `skipDuplicates` does; events on the kit's 2027-01-14. */
function setup() {
  const kit = adminOccasionTestKit();
  const outbox: string[] = [];
  const notices = new OutboxOccasionNotices({
    write: (key) => {
      if (!outbox.includes(key)) outbox.push(key);
      return Promise.resolve();
    },
  });
  const useCase = new SendOccasionRemindersUseCase(
    kit.requests,
    notices,
    kit.transactions,
    kit.clock,
  );
  const withStatus = async (status: OccasionRequest['status']) =>
    kit.requests.save({ ...(await kit.open(2)), status }, []);
  const runAt = async (iso: string) => {
    kit.clock.set(new Date(iso));
    return useCase.execute();
  };
  return { outbox, withStatus, runAt };
}

it('sends d3 once from 09:00 Riyadh 3 days before, catching up later that day, never before 09:00', async () => {
  const { outbox, withStatus, runAt } = setup();
  const request = await withStatus('deposit_paid');
  expect(await runAt('2027-01-11T05:59:59.999Z')).toBe(0); // 08:59 Riyadh
  expect(await runAt('2027-01-10T22:00:00.000Z')).toBe(0); // 01:00 Riyadh, 22:00 UTC
  expect(outbox).toEqual([]);
  expect(await runAt('2027-01-11T20:59:00.000Z')).toBe(1); // 23:59 Riyadh, the first run of the day
  expect(await runAt('2027-01-11T06:05:00.000Z')).toBe(1);
  expect(outbox).toEqual([`occasion-reminder-d3:${request.id}:2027-01-14`]);
});

it('sends d1 from 09:00 Riyadh the day before, and no stale d3 then or after the event', async () => {
  const { outbox, withStatus, runAt } = setup();
  const request = await withStatus('scheduled');
  expect(await runAt('2027-01-11T21:00:00.000Z')).toBe(0); // 00:00 Riyadh, 2 days before
  expect(await runAt('2027-01-12T06:00:00.000Z')).toBe(0); // 09:00 Riyadh, 2 days before
  expect(await runAt('2027-01-13T05:59:00.000Z')).toBe(0); // 08:59 Riyadh, the day before
  expect(await runAt('2027-01-13T06:00:00.000Z')).toBe(1);
  expect(await runAt('2027-01-14T06:00:00.000Z')).toBe(0); // the event day
  expect(await runAt('2027-01-15T06:00:00.000Z')).toBe(0);
  expect(outbox).toEqual([`occasion-reminder-d1:${request.id}:2027-01-14`]);
});

it('reminds only deposit_paid and scheduled requests', async () => {
  const { outbox, withStatus, runAt } = setup();
  for (const status of [
    'needs_quote',
    'quoted',
    'accepted',
    'expired',
    'fulfilled',
    'cancelled',
  ] as const)
    await withStatus(status);
  const paid = await withStatus('deposit_paid');
  const scheduled = await withStatus('scheduled');
  await runAt('2027-01-13T06:00:00.000Z');
  expect(outbox).toEqual([
    `occasion-reminder-d1:${paid.id}:2027-01-14`,
    `occasion-reminder-d1:${scheduled.id}:2027-01-14`,
  ]);
});
