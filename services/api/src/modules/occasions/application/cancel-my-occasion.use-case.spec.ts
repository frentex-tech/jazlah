import { linkedAnimal } from '../domain/fakes/linked-animal.fake';
import { CancelMyOccasionUseCase } from './cancel-my-occasion.use-case';
import { OCCASION_KIT, occasionTestKit } from './occasion-test-kit.fake';

/** Replays the first result of a key, as `IdempotencyRunner` does. */
function replaying() {
  const outcomes = new Map<string, unknown>();
  return {
    runOnce: async <T>(op: string, key: string, work: () => Promise<T>) => {
      const id = `${op}:${key}`;
      if (outcomes.has(id)) return outcomes.get(id) as T;
      const result = await work();
      outcomes.set(id, result);
      return result;
    },
  };
}

function setUp() {
  const kit = occasionTestKit(replaying());
  const useCase = new CancelMyOccasionUseCase(
    kit.requests,
    kit.transactions,
    kit.idempotency,
    kit.pickupPoints,
    kit.names,
    kit.clock,
    kit.orders,
    kit.desk,
    kit.operations,
    kit.linkedAnimals,
    kit.linkedAnimals,
  );
  const command = (
    requestId: string,
    userId: string = OCCASION_KIT.userId,
  ) => ({
    userId,
    requestId,
    idempotencyKey: 'key-1',
    reason: 'تغيّر الموعد',
    refundTo: null,
  });
  return { ...kit, useCase, command };
}

describe('CancelMyOccasionUseCase', () => {
  it('gives an unpaid request’s linked animal back (C10)', async () => {
    const { useCase, seed, command, linkedAnimals } = setUp();
    const request = await seed({ status: 'needs_quote' });
    linkedAnimals.animals.set(request.id, linkedAnimal(50_000, 5_000));
    await useCase.execute(command(request.id));
    expect(linkedAnimals.released).toEqual([request.id]);
  });

  it.each(['needs_quote', 'quoted', 'accepted', 'expired'] as const)(
    'cancels a %s request with no order, under its lock',
    async (status) => {
      const { useCase, seed, command, requests } = setUp();
      const request = await seed({ status });
      const view = await useCase.execute(command(request.id));
      expect(view.request).toMatchObject({
        status: 'cancelled',
        cancelledBy: 'customer',
        cancelReason: 'تغيّر الموعد',
      });
      expect(view.request.events.at(-1)?.kind).toBe('cancelled');
      expect(requests.locks).toEqual([request.id]);
    },
  );

  it('answers a repeat of the same key with the request as it is, cancelling once', async () => {
    const { useCase, seed, command } = setUp();
    const request = await seed();
    await useCase.execute(command(request.id));
    const again = await useCase.execute(command(request.id));
    expect(again.request.status).toBe('cancelled');
    expect(
      again.request.events.filter((e) => e.kind === 'cancelled'),
    ).toHaveLength(1);
  });

  it('cancels a paid request with its order, locking the order first, refunding as asked', async () => {
    const { useCase, seed, command, requests, orders, desk } = setUp();
    orders.states.set('order-1', {
      id: 'order-1',
      number: 'JZ-270104-0001',
      status: 'new',
      payments: [],
      refunds: [],
    });
    const paid = await seed({ status: 'deposit_paid', orderId: 'order-1' });
    const view = await useCase.execute({
      ...command(paid.id),
      refundTo: 'wallet',
    });
    expect(view.request.status).toBe('cancelled');
    expect(orders.locks).toEqual(['order-1']);
    expect(requests.locks).toEqual([paid.id]);
    expect(desk.cancels).toEqual([
      {
        orderId: 'order-1',
        userId: OCCASION_KIT.userId,
        note: 'تغيّر الموعد',
        refundTo: 'wallet',
        idempotencyKey: 'key-1',
      },
    ]);
  });

  it('refuses CANCEL_NOT_ALLOWED once the order is being prepared, and a cancelled request', async () => {
    const { useCase, seed, command, orders, desk } = setUp();
    orders.states.set('order-1', {
      id: 'order-1',
      number: 'JZ-270104-0001',
      status: 'preparing',
      payments: [],
      refunds: [],
    });
    const preparing = await seed({ status: 'scheduled', orderId: 'order-1' });
    await expect(useCase.execute(command(preparing.id))).rejects.toMatchObject({
      code: 'CANCEL_NOT_ALLOWED',
    });
    expect(desk.cancels).toEqual([]);
    const done = await seed({ status: 'cancelled' });
    await expect(
      useCase.execute({ ...command(done.id), idempotencyKey: 'key-3' }),
    ).rejects.toMatchObject({ code: 'OCCASION_ACTION_NOT_ALLOWED' });
  });

  it('cancels an accepted or expired request whose order waits for its first payment, cancelling that order', async () => {
    const { useCase, seed, command, orders, desk } = setUp();
    for (const [n, status] of [
      [1, 'accepted'],
      [2, 'expired'],
    ] as const) {
      orders.states.set(`order-${n}`, {
        id: `order-${n}`,
        number: `JZ-270104-000${n}`,
        status: 'pending_payment',
        payments: [],
        refunds: [],
      });
      const request = await seed({ status, orderId: `order-${n}` });
      const view = await useCase.execute({
        ...command(request.id),
        idempotencyKey: `key-${n}`,
      });
      expect(view.request.status).toBe('cancelled');
    }
    expect(desk.unpaidCancels).toEqual(['order-1', 'order-2']);
    expect(desk.cancels).toEqual([]);
  });

  it('cancels an expired request whose order was cancelled already, touching no order', async () => {
    const { useCase, seed, command, orders, desk } = setUp();
    orders.states.set('order-1', {
      id: 'order-1',
      number: 'JZ-270104-0001',
      status: 'cancelled',
      payments: [],
      refunds: [],
    });
    const request = await seed({ status: 'expired', orderId: 'order-1' });
    const view = await useCase.execute(command(request.id));
    expect(view.request.status).toBe('cancelled');
    expect(desk.unpaidCancels).toEqual([]);
    expect(desk.cancels).toEqual([]);
  });

  it('answers NOT_FOUND for another customer’s request', async () => {
    const { useCase, seed, command } = setUp();
    const request = await seed();
    await expect(
      useCase.execute(command(request.id, OCCASION_KIT.otherUserId)),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
