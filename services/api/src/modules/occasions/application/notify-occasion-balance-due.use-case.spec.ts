import type { OccasionRequest } from '../domain/occasion-request.type';
import { OutboxOccasionNotices } from '../infrastructure/outbox-occasion-notices';
import { adminOccasionTestKit } from './admin-occasion-test-kit.fake';
import { NotifyOccasionBalanceDueUseCase } from './notify-occasion-balance-due.use-case';

/** 00:00 Riyadh on 2027-01-13, the day before the kit's event (contract §5.3, Ex A). */
const DUE_AT = new Date('2027-01-12T21:00:00.000Z');
const HOUR_MS = 3_600_000;

/** The real notices over an outbox that keeps one row per key, as `skipDuplicates` does. */
function setup() {
  const kit = adminOccasionTestKit();
  const outbox = new Map<string, string>();
  const notices = new OutboxOccasionNotices({
    write: (key, _topic, payload) => {
      if (!outbox.has(key)) outbox.set(key, payload.kind ?? '');
      return Promise.resolve();
    },
  });
  const useCase = new NotifyOccasionBalanceDueUseCase(
    kit.requests,
    notices,
    kit.transactions,
    kit.clock,
  );
  const depositPaid = async (
    over: Partial<{
      method: 'online' | 'cod' | null;
      status: OccasionRequest['status'];
    }> = {},
  ) => {
    const opened = await kit.open(2);
    return kit.requests.save(
      {
        ...opened,
        status: over.status ?? 'deposit_paid',
        balanceMethod: over.method ?? null,
        balanceDueAt: DUE_AT,
      },
      [],
    );
  };
  const at = (ms: number) => kit.clock.set(new Date(DUE_AT.getTime() + ms));
  const overdueRows = async (id: string) =>
    (await kit.requests.findForAdmin(id))?.events.filter(
      (e) => e.kind === 'balance_overdue',
    ) ?? [];
  return { kit, outbox, useCase, depositPaid, at, overdueRows };
}

it('sends occasion_balance_due once from 24 h before balanceDueAt, not earlier', async () => {
  const { outbox, useCase, depositPaid, at, kit } = setup();
  const request = await depositPaid();
  at(-24 * HOUR_MS - 1);
  expect(await useCase.execute()).toBe(0);
  expect(outbox.size).toBe(0);
  at(-24 * HOUR_MS);
  await useCase.execute();
  at(-HOUR_MS);
  await useCase.execute();
  expect([...outbox]).toEqual([
    [`occasion-balance-due:${request.id}`, 'occasion_balance_due'],
  ]);
  expect(
    (await kit.requests.findForAdmin(request.id))?.balanceOverdueAt,
  ).toBeNull();
});

it('marks the balance overdue once at balanceDueAt, with one timeline row and one notice, and cancels nothing', async () => {
  const { outbox, useCase, depositPaid, at, kit, overdueRows } = setup();
  const request = await depositPaid();
  at(-HOUR_MS);
  await useCase.execute();
  at(-1);
  expect(await useCase.execute()).toBe(0);
  at(0);
  expect(await useCase.execute()).toBe(1);
  at(5 * 60_000);
  expect(await useCase.execute()).toBe(0);
  expect(
    (await kit.requests.findForAdmin(request.id))?.balanceOverdueAt,
  ).toEqual(DUE_AT);
  expect(await overdueRows(request.id)).toMatchObject([
    { kind: 'balance_overdue', actorType: 'system', createdAt: DUE_AT },
  ]);
  expect([...outbox.values()]).toEqual([
    'occasion_balance_due',
    'occasion_balance_overdue',
  ]);
  expect((await kit.requests.findForAdmin(request.id))?.status).toBe(
    'deposit_paid',
  );
});

it('sends only the overdue notice when first seen past balanceDueAt', async () => {
  const { outbox, useCase, depositPaid, at } = setup();
  const request = await depositPaid();
  at(HOUR_MS);
  expect(await useCase.execute()).toBe(1);
  expect([...outbox.keys()]).toEqual([
    `occasion-balance-overdue:${request.id}:${DUE_AT.toISOString()}`,
  ]);
});

it('leaves a cash balance and a request no longer deposit_paid alone', async () => {
  const { outbox, useCase, depositPaid, at, kit } = setup();
  const cash = await depositPaid({ method: 'cod' });
  const scheduled = await depositPaid({ status: 'scheduled' });
  const quoted = await depositPaid({ status: 'quoted' });
  at(HOUR_MS);
  expect(await useCase.execute()).toBe(0);
  expect(outbox.size).toBe(0);
  for (const { id } of [cash, scheduled, quoted])
    expect((await kit.requests.findForAdmin(id))?.balanceOverdueAt).toBeNull();
});

it('sends no due notice to a request paid between the list and its lock', async () => {
  const { outbox, depositPaid, at, kit } = setup();
  const request = await depositPaid();
  const listed = await kit.requests.listBalanceDue(DUE_AT);
  await kit.requests.save({ ...request, status: 'scheduled' }, []);
  const useCase = new NotifyOccasionBalanceDueUseCase(
    {
      listBalanceDue: () => Promise.resolve(listed),
      markBalanceOverdueIfDue: (id, now) =>
        kit.requests.markBalanceOverdueIfDue(id, now),
      lockForWrite: (id) => kit.requests.lockForWrite(id),
    },
    new OutboxOccasionNotices({
      write: (key) => {
        outbox.set(key, '');
        return Promise.resolve();
      },
    }),
    kit.transactions,
    kit.clock,
  );
  at(-HOUR_MS);
  await useCase.execute();
  at(0);
  expect(await useCase.execute()).toBe(0);
  expect(outbox.size).toBe(0);
});
