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
    kit.notices,
    kit.transactions,
    kit.clock,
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
