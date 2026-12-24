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
  );
  return { ...kit, useCase };
}

describe('FollowOccasionOrderUseCase', () => {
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
