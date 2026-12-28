import { linkedAnimal } from '../domain/fakes/linked-animal.fake';
import { FollowOccasionOrderUseCase } from './follow-occasion-order.use-case';
import { occasionTestKit } from './occasion-test-kit.fake';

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

function followKit() {
  const kit = occasionTestKit(replaying());
  const useCase = new FollowOccasionOrderUseCase(
    kit.requests,
    kit.bookings,
    kit.transactions,
    kit.idempotency,
    kit.clock,
    kit.orders,
    kit.linkedAnimals,
  );
  return { ...kit, useCase };
}

describe('FollowOccasionOrderUseCase', () => {
  it('gives a linked animal back once when the order is cancelled, twice (C10)', async () => {
    const { useCase, seed, linkedAnimals } = followKit();
    const request = await seed({ status: 'deposit_paid', orderId: 'order-1' });
    linkedAnimals.animals.set(request.id, linkedAnimal(50_000, 5_000));
    const change = {
      orderId: 'order-1',
      from: 'new',
      to: 'cancelled',
      actorType: 'admin',
    } as const;
    await useCase.execute(change);
    await useCase.execute(change);
    expect(linkedAnimals.released).toEqual([request.id]);
  });

  it('keeps a linked animal on delivery', async () => {
    const { useCase, seed, linkedAnimals } = followKit();
    const request = await seed({ status: 'scheduled', orderId: 'order-1' });
    linkedAnimals.animals.set(request.id, linkedAnimal(50_000, 5_000));
    await useCase.execute({
      orderId: 'order-1',
      from: 'out_for_delivery',
      to: 'delivered',
      actorType: 'vendor',
    });
    expect(linkedAnimals.released).toEqual([]);
  });

  it('cancels the request and gives its carcasses back once when its order is cancelled before preparing', async () => {
    const { useCase, seed, requests, bookings } = followKit();
    const request = await seed({ status: 'deposit_paid', orderId: 'order-1' });
    bookings.booked.set('2027-01-14', 5);
    const change = {
      orderId: 'order-1',
      from: 'new',
      to: 'cancelled',
      actorType: 'vendor',
    } as const;
    await useCase.execute(change);
    await useCase.execute(change);
    const stored = await requests.findForAdmin(request.id);
    expect(stored).toMatchObject({ status: 'cancelled', cancelledBy: 'admin' });
    expect(stored?.events.filter((e) => e.kind === 'cancelled')).toHaveLength(
      1,
    );
    expect(bookings.booked.get('2027-01-14')).toBe(3);
  });

  it('keeps the carcasses held for an order cancelled from preparing on', async () => {
    const { useCase, seed, requests, bookings } = followKit();
    const request = await seed({ status: 'scheduled', orderId: 'order-1' });
    bookings.booked.set('2027-01-14', 2);
    await useCase.execute({
      orderId: 'order-1',
      from: 'preparing',
      to: 'cancelled',
      actorType: 'admin',
    });
    expect((await requests.findForAdmin(request.id))?.status).toBe('cancelled');
    expect(bookings.booked.get('2027-01-14')).toBe(2);
  });

  it('ends the request as cancelled once when its order is returned, keeping the carcasses held', async () => {
    const { useCase, seed, requests, bookings } = followKit();
    const request = await seed({ status: 'scheduled', orderId: 'order-1' });
    bookings.booked.set('2027-01-14', 2);
    const change = {
      orderId: 'order-1',
      from: 'delivery_failed',
      to: 'returned',
      actorType: 'admin',
    } as const;
    await useCase.execute(change);
    await useCase.execute(change);
    const stored = await requests.findForAdmin(request.id);
    expect(stored).toMatchObject({ status: 'cancelled', cancelledBy: 'admin' });
    expect(stored?.events.filter((e) => e.kind === 'cancelled')).toHaveLength(
      1,
    );
    expect(bookings.booked.get('2027-01-14')).toBe(2);
  });

  it('carries the order’s reason to the request on an admin cancel and a return, and none without one (QA P-2)', async () => {
    const { useCase, seed, requests, orders } = followKit();
    const cancelled = await seed({ status: 'scheduled', orderId: 'order-1' });
    const returned = await seed({ status: 'scheduled', orderId: 'order-2' });
    const silent = await seed({ status: 'scheduled', orderId: 'order-3' });
    orders.closeReasons.set('order-1', 'تعذر التسليم');
    orders.closeReasons.set('order-2', 'رفض العميل الاستلام');
    await useCase.execute({
      orderId: 'order-1',
      from: 'ready',
      to: 'cancelled',
      actorType: 'admin',
    });
    for (const orderId of ['order-2', 'order-3'])
      await useCase.execute({
        orderId,
        from: 'delivery_failed',
        to: 'returned',
        actorType: 'admin',
      });
    const reasonOf = async (id: string) => {
      const stored = await requests.findForAdmin(id);
      return [
        stored?.cancelledBy,
        stored?.cancelReason,
        stored?.events.find((e) => e.kind === 'cancelled')?.note,
      ];
    };
    expect(await reasonOf(cancelled.id)).toEqual([
      'admin',
      'تعذر التسليم',
      'تعذر التسليم',
    ]);
    expect(await reasonOf(returned.id)).toEqual([
      'admin',
      'رفض العميل الاستلام',
      'رفض العميل الاستلام',
    ]);
    expect(await reasonOf(silent.id)).toEqual(['admin', null, null]);
  });

  it('fulfils on delivery or collection, and leaves a request that already ended', async () => {
    const { useCase, seed, requests, bookings } = followKit();
    const request = await seed({ status: 'scheduled', orderId: 'order-1' });
    await useCase.execute({
      orderId: 'order-1',
      from: 'out_for_delivery',
      to: 'delivered',
      actorType: 'vendor',
    });
    expect((await requests.findForAdmin(request.id))?.status).toBe('fulfilled');
    const ended = await seed({
      status: 'cancelled',
      cancelledBy: 'customer',
      orderId: 'order-2',
    });
    bookings.booked.set('2027-01-14', 2);
    await useCase.execute({
      orderId: 'order-2',
      from: 'new',
      to: 'cancelled',
      actorType: 'customer',
    });
    const after = await requests.findForAdmin(ended.id);
    expect(after?.events.filter((e) => e.kind === 'cancelled')).toHaveLength(0);
    expect(bookings.booked.get('2027-01-14')).toBe(0);
  });
});
