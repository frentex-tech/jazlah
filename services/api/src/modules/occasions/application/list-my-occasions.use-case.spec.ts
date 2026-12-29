import { ListMyOccasionsUseCase } from './list-my-occasions.use-case';
import { OCCASION_KIT, occasionTestKit } from './occasion-test-kit.fake';

function setUp() {
  const kit = occasionTestKit();
  const useCase = new ListMyOccasionsUseCase(
    kit.requests,
    kit.notices,
    kit.transactions,
    kit.clock,
    kit.pickupPoints,
    kit.orders,
    kit.operations,
    kit.linkedAnimals,
  );
  return { ...kit, useCase };
}

describe('ListMyOccasionsUseCase', () => {
  it('lists only the customer’s requests, newest first', async () => {
    const { useCase, seed, clock } = setUp();
    const older = await seed();
    clock.set(new Date('2027-01-04T10:00:00Z'));
    const newer = await seed();
    await seed({ userId: OCCASION_KIT.otherUserId });
    const { page, now } = await useCase.execute(OCCASION_KIT.userId, {
      cursor: null,
      limit: 20,
    });
    expect(page.items.map((r) => r.id)).toEqual([newer.id, older.id]);
    expect(page.nextCursor).toBeNull();
    expect(now).toEqual(new Date('2027-01-04T10:00:00Z'));
  });

  it('expires a quote that ran out before answering it, notifying once', async () => {
    const { useCase, seed, clock, notices } = setUp();
    const request = await seed();
    clock.set(new Date('2027-01-06T09:00:00Z'));
    const page = { cursor: null, limit: 20 };
    const { page: first } = await useCase.execute(OCCASION_KIT.userId, page);
    expect(first.items[0]?.status).toBe('expired');
    await useCase.execute(OCCASION_KIT.userId, page);
    expect(notices.sent).toEqual([
      { kind: 'occasion_expired', requestId: request.id },
    ]);
  });

  it('gives each row the detail’s action context: a scheduled request’s order still cancellable (OCC-F4)', async () => {
    const { useCase, seed, orders } = setUp();
    orders.states.set('order-1', {
      id: 'order-1',
      number: 'JZ-270104-0001',
      status: 'new',
      payments: [],
      refunds: [],
    });
    const scheduled = await seed({ status: 'scheduled', orderId: 'order-1' });
    const unpaid = await seed();
    const { contexts } = await useCase.execute(OCCASION_KIT.userId, {
      cursor: null,
      limit: 20,
    });
    expect(contexts.get(scheduled.id)).toEqual({
      orderCancellable: true,
      codBalance: false,
    });
    expect(contexts.get(unpaid.id)).toEqual({
      orderCancellable: false,
      codBalance: false,
    });
  });
});
