import { adminOccasionTestKit } from './admin-occasion-test-kit.fake';
import { ListAdminOccasionsUseCase } from './list-admin-occasions.use-case';

const FIRST = { cursor: null, limit: 20 };

async function setup() {
  const kit = adminOccasionTestKit();
  const quoted = await kit.open(2, {
    createdAt: new Date('2027-01-04T10:00:00.000Z'),
  });
  const waiting = await kit.open(8, {
    createdAt: new Date('2027-01-04T08:00:00.000Z'),
    eventDate: '2027-01-20',
  });
  const useCase = new ListAdminOccasionsUseCase(
    kit.requests,
    kit.customers,
    kit.pickupPoints,
    kit.notices,
    kit.transactions,
    kit.clock,
    kit.orders,
    kit.linkedAnimals,
  );
  return { kit, useCase, quoted, waiting };
}

it('lists needs_quote first, then the rest newest first, with each customer', async () => {
  const { useCase, quoted, waiting } = await setup();
  const view = await useCase.execute({}, FIRST);
  expect(view.page.items.map((r) => r.id)).toEqual([waiting.id, quoted.id]);
  expect(view.customers.get('customer-1')).toMatchObject({ name: 'خالد' });
});

it('finds by request number (Arabic digits too), customer name or mobile, and filters status and event days', async () => {
  const { useCase, quoted, waiting } = await setup();
  const ids = async (query: Parameters<typeof useCase.execute>[0]) =>
    (await useCase.execute(query, FIRST)).page.items.map((r) => r.id);
  expect(await ids({ q: 'OC-1002' })).toEqual([waiting.id]);
  expect(await ids({ q: '١٠٠١' })).toEqual([quoted.id]);
  expect(await ids({ q: 'خالد' })).toEqual([waiting.id, quoted.id]);
  expect(await ids({ q: '0000001' })).toEqual([waiting.id, quoted.id]);
  expect(await ids({ q: 'nobody' })).toEqual([]);
  expect(await ids({ status: 'quoted' })).toEqual([quoted.id]);
  expect(await ids({ from: '2027-01-15' })).toEqual([waiting.id]);
  expect(await ids({ to: '2027-01-14' })).toEqual([quoted.id]);
  expect(await ids({ balanceOverdue: true })).toEqual([]);
});

it('finds by order number, whole in any case or its end, Arabic digits too (QA P-2 P-3)', async () => {
  const { kit, useCase, quoted, waiting } = await setup();
  kit.requests.requests = kit.requests.requests.map((r) =>
    r.id === quoted.id
      ? { ...r, status: 'deposit_paid', orderId: 'order-1' }
      : r,
  );
  kit.orders.states.set('order-1', {
    id: 'order-1',
    number: 'JZ-270104-0019',
    status: 'confirmed',
    payments: [],
    refunds: [],
  });
  const ids = async (q: string) =>
    (await useCase.execute({ q }, FIRST)).page.items.map((r) => r.id);
  expect(await ids('JZ-270104-0019')).toEqual([quoted.id]);
  expect(await ids('jz-270104-0019')).toEqual([quoted.id]);
  expect(await ids('0019')).toEqual([quoted.id]);
  expect(await ids('٠٠١٩')).toEqual([quoted.id]);
  expect(await ids('JZ-270104-0020')).toEqual([]);
  expect(waiting.orderId).toBeNull();
});

it('expires a quote that ran out on read, notifying once', async () => {
  const { kit, useCase, quoted } = await setup();
  kit.clock.set(new Date('2027-01-06T10:00:00.000Z'));
  const first = await useCase.execute({}, FIRST);
  await useCase.execute({}, FIRST);
  expect(first.page.items.find((r) => r.id === quoted.id)?.status).toBe(
    'expired',
  );
  expect(kit.notices.sent).toEqual([
    { kind: 'occasion_expired', requestId: quoted.id },
  ]);
});

it('drops a row that expired on read from a status filter it no longer matches', async () => {
  const { kit, useCase, quoted } = await setup();
  kit.clock.set(new Date('2027-01-06T10:00:00.000Z'));
  const ids = async (status: 'quoted' | 'expired') =>
    (await useCase.execute({ status }, FIRST)).page.items.map((r) => r.id);
  expect(await ids('quoted')).toEqual([]);
  expect(await ids('expired')).toEqual([quoted.id]);
});

it('reads the pickup point only for a page with a pickup row', async () => {
  const { kit, useCase, quoted } = await setup();
  expect((await useCase.execute({}, FIRST)).pickupPoint).toBeNull();
  kit.requests.requests = kit.requests.requests.map((r) =>
    r.id === quoted.id ? { ...r, fulfilment: 'pickup', address: null } : r,
  );
  expect((await useCase.execute({}, FIRST)).pickupPoint).toEqual(
    kit.pickupPoints.point,
  );
});

it('filters the overdue balances and names each row’s order', async () => {
  const { kit, useCase, quoted } = await setup();
  kit.requests.requests = kit.requests.requests.map((r) =>
    r.id === quoted.id
      ? {
          ...r,
          status: 'deposit_paid',
          orderId: 'order-1',
          balanceOverdueAt: new Date('2027-01-12T21:00:00.000Z'),
        }
      : r,
  );
  kit.orders.states.set('order-1', {
    id: 'order-1',
    number: 'JZ-270104-0007',
    status: 'confirmed',
    payments: [],
    refunds: [],
  });
  const view = await useCase.execute({ balanceOverdue: true }, FIRST);
  expect(view.page.items.map((r) => r.id)).toEqual([quoted.id]);
  expect(view.orderNumbers.get('order-1')).toBe('JZ-270104-0007');
});
