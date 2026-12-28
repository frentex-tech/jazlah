import { linkedAnimal } from '../domain/fakes/linked-animal.fake';
import { Money } from '@common/money/money';
import { adminOccasionTestKit } from './admin-occasion-test-kit.fake';
import { ExpireOccasionQuotesUseCase } from './expire-occasion-quotes.use-case';

it('expires the quotes that ran out once, with one notification each, and leaves the rest', async () => {
  const kit = adminOccasionTestKit();
  const due = await kit.open(2);
  const later = await kit.open(2, {
    createdAt: new Date('2027-01-05T09:00:00.000Z'),
  });
  const waiting = await kit.open(8);
  const useCase = new ExpireOccasionQuotesUseCase(
    kit.requests,
    kit.notices,
    kit.transactions,
    kit.clock,
    kit.orders,
    kit.desk,
    kit.bookings,
    kit.idempotency,
    kit.linkedAnimals,
  );
  kit.clock.set(new Date('2027-01-06T09:00:00.000Z'));
  kit.linkedAnimals.animals.set(due.id, linkedAnimal(50_000, 5_000));
  expect(await useCase.execute()).toBe(1);
  expect(await useCase.execute()).toBe(0);
  expect(kit.linkedAnimals.released).toEqual([due.id]);
  const statusOf = async (id: string) =>
    (await kit.requests.findForAdmin(id))?.status;
  expect(await statusOf(due.id)).toBe('expired');
  expect(await statusOf(later.id)).toBe('quoted');
  expect(await statusOf(waiting.id)).toBe('needs_quote');
  expect(kit.notices.sent).toEqual([
    { kind: 'occasion_expired', requestId: due.id },
  ]);
});

it('expires an accepted request whose order waits unpaid, cancelling the order, but waits on an attempt under 15 minutes old', async () => {
  const kit = adminOccasionTestKit();
  const opened = await kit.open(2);
  kit.requests.requests = kit.requests.requests.map((r) =>
    r.id === opened.id ? { ...r, status: 'accepted', orderId: 'order-1' } : r,
  );
  kit.orders.states.set('order-1', {
    id: 'order-1',
    number: 'JZ-270104-0001',
    status: 'pending_payment',
    payments: [
      {
        id: 'payment-1',
        part: 'deposit',
        status: 'initiated',
        method: 'mada',
        amount: Money.of(90_750),
        createdAt: new Date('2027-01-06T08:50:00.000Z'),
        late: false,
      },
    ],
    refunds: [],
  });
  const useCase = new ExpireOccasionQuotesUseCase(
    kit.requests,
    kit.notices,
    kit.transactions,
    kit.clock,
    kit.orders,
    kit.desk,
    kit.bookings,
    kit.idempotency,
    kit.linkedAnimals,
  );
  kit.clock.set(new Date('2027-01-06T09:04:00.000Z'));
  expect(await useCase.execute()).toBe(0);
  expect(kit.desk.unpaidCancels).toEqual([]);
  kit.clock.set(new Date('2027-01-06T09:06:00.000Z'));
  expect(await useCase.execute()).toBe(1);
  expect(await useCase.execute()).toBe(0);
  expect((await kit.requests.findForAdmin(opened.id))?.status).toBe('expired');
  expect(kit.desk.unpaidCancels).toEqual(['order-1']);
  expect(kit.orders.locks).toContain('order-1');
  expect(kit.notices.sent).toEqual([
    { kind: 'occasion_expired', requestId: opened.id },
  ]);
});

it('gives back once the carcasses of a request whose order was cancelled before preparing, as a safety net for the subscriber', async () => {
  const kit = adminOccasionTestKit();
  const before = await kit.open(2);
  const preparing = await kit.open(2);
  const open = await kit.open(2);
  kit.requests.requests = kit.requests.requests.map((r) => {
    if (r.id === before.id)
      return { ...r, status: 'cancelled', orderId: 'order-1' };
    if (r.id === preparing.id)
      return { ...r, status: 'cancelled', orderId: 'order-2' };
    if (r.id === open.id)
      return { ...r, status: 'scheduled', orderId: 'order-3' };
    return r;
  });
  for (const [id, status] of [
    ['order-1', 'cancelled'],
    ['order-2', 'cancelled'],
    ['order-3', 'confirmed'],
  ] as const)
    kit.orders.states.set(id, {
      id,
      number: 'JZ-270104-0001',
      status,
      payments: [],
      refunds: [],
    });
  kit.orders.cancelledFroms.set('order-2', 'preparing');
  kit.bookings.booked.set(before.eventDate, 6);
  const outcomes = new Map<string, unknown>();
  const replaying = {
    runOnce: async <T>(op: string, key: string, work: () => Promise<T>) => {
      const id = `${op}:${key}`;
      if (outcomes.has(id)) return outcomes.get(id) as T;
      const result = await work();
      outcomes.set(id, result);
      return result;
    },
  };
  const useCase = new ExpireOccasionQuotesUseCase(
    kit.requests,
    kit.notices,
    kit.transactions,
    kit.clock,
    kit.orders,
    kit.desk,
    kit.bookings,
    replaying,
    kit.linkedAnimals,
  );
  await useCase.execute();
  await useCase.execute();
  expect(kit.bookings.booked.get(before.eventDate)).toBe(4);
});
