import { Money } from '@common/money/money';
import type { Order } from '@modules/orders';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import { FollowAnimalOrderUseCase } from './follow-animal-order.use-case';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

function setup(slaughteredAt: Date | null = null) {
  const kit = reservedAnimalsKit();
  const order: Partial<Order> = { slaughteredAt };
  const follow = new FollowAnimalOrderUseCase(
    kit.animals,
    // a unit test's partial double: the use case reads `slaughteredAt`
    { execute: () => Promise.resolve(order as Order) },
    kit.transactions,
    kit.clock,
    kit.earnings,
  );
  const seedScheduled = (credit = 0) =>
    seedAnimal(kit.animals, (a) =>
      ReservedAnimalStateMachine.schedule(
        ReservedAnimalStateMachine.depositCaptured(
          { ...a, visitFeeCredit: Money.of(credit) },
          'mada',
          KIT.now,
        ),
        'order-1',
        KIT.now,
      ),
    );
  /** An animal linked to occasion request-1, whose order is order-1 (`reservedAnimalId`). */
  const seedLinked = async () => {
    const animal = await seedAnimal(kit.animals, (a) => ({
      ...ReservedAnimalStateMachine.depositCaptured(
        { ...a, visitFeeCredit: Money.of(3_000) },
        'mada',
        KIT.now,
      ),
      status: 'linked_occasion',
      occasionRequestId: 'request-1',
    }));
    Object.assign(order, {
      occasionRequestId: 'request-1',
      reservedAnimalId: animal.id,
    });
    return animal;
  };
  return { kit, follow, seedScheduled, seedLinked, order };
}

describe('FollowAnimalOrderUseCase', () => {
  it('gives the animal back deposit_paid when its order is cancelled before slaughter', async () => {
    const { kit, follow, seedScheduled } = setup();
    const animal = await seedScheduled();
    await follow.execute({ orderId: 'order-1', to: 'cancelled' });
    const stored = await kit.animals.findById(animal.id);
    expect([stored?.status, stored?.orderId]).toEqual(['deposit_paid', null]);
    expect(stored?.deposit.halalas).toBe(50_000);
  });

  it('marks the animal slaughtered when its order is slaughtered, delivered or collected', async () => {
    for (const to of ['preparing', 'delivered', 'collected'] as const) {
      const { kit, follow, seedScheduled } = setup();
      const animal = await seedScheduled();
      await follow.execute({ orderId: 'order-1', to });
      expect((await kit.animals.findById(animal.id))?.status).toBe(
        'slaughtered',
      );
    }
  });

  it('takes the slaughter time from the order, or now when it has none (P5A3-3)', async () => {
    const at = new Date(KIT.now.getTime() - 10 * 60_000);
    for (const [orderAt, expected] of [
      [at, at],
      [null, KIT.now],
    ] as const) {
      const { kit, follow, seedScheduled } = setup(orderAt);
      const animal = await seedScheduled();
      await follow.execute({ orderId: 'order-1', to: 'delivered' });
      expect((await kit.animals.findById(animal.id))?.slaughteredAt).toEqual(
        expected,
      );
    }
    const { kit, follow, seedLinked } = setup(at);
    const linked = await seedLinked();
    await follow.execute({ orderId: 'order-1', to: 'preparing' });
    expect((await kit.animals.findById(linked.id))?.slaughteredAt).toEqual(at);
  });

  it('keeps the animal slaughtered when the order is cancelled after slaughter', async () => {
    const { kit, follow, seedScheduled } = setup(KIT.now);
    const animal = await seedScheduled();
    await follow.execute({ orderId: 'order-1', to: 'cancelled' });
    expect((await kit.animals.findById(animal.id))?.status).toBe('slaughtered');
  });

  it('applies a change once: a repeat, or an order no animal holds, changes nothing', async () => {
    const { kit, follow, seedScheduled } = setup();
    const animal = await seedScheduled();
    await follow.execute({ orderId: 'order-1', to: 'cancelled' });
    const once = await kit.animals.findById(animal.id);
    await follow.execute({ orderId: 'order-1', to: 'cancelled' });
    await follow.execute({ orderId: 'order-9', to: 'delivered' });
    expect(await kit.animals.findById(animal.id)).toEqual(once);
  });

  it("keeps the credit and the paid deposit the vendor's when the order is cancelled or returned after slaughter, once (H1)", async () => {
    for (const to of ['cancelled', 'returned'] as const) {
      const { kit, follow, seedScheduled } = setup(KIT.now);
      const animal = await seedScheduled(5_000);
      await follow.execute({ orderId: 'order-1', to: 'preparing' });
      await follow.execute({ orderId: 'order-1', to });
      await follow.execute({ orderId: 'order-1', to });
      expect(
        kit.earnings.entries.map((e) => [e.referenceType, e.grossHalalas]),
      ).toEqual([
        ['visit-fee-credit', 5_000],
        ['animal-deposit', 50_000],
      ]);
      expect(kit.earnings.entries[0]?.referenceId).toBe(animal.id);
    }
  });

  it('earns nothing when the order is cancelled before slaughter or is delivered', async () => {
    for (const to of ['cancelled', 'delivered'] as const) {
      const { kit, follow, seedScheduled } = setup();
      await seedScheduled(5_000);
      await follow.execute({ orderId: 'order-1', to });
      expect(kit.earnings.entries).toEqual([]);
    }
  });

  it('marks an occasion-linked animal slaughtered when the occasion order is slaughtered or delivered (P5A2-1)', async () => {
    for (const to of ['preparing', 'delivered'] as const) {
      const { kit, follow, seedLinked } = setup();
      const animal = await seedLinked();
      await follow.execute({ orderId: 'order-1', to });
      expect(await kit.animals.findById(animal.id)).toMatchObject({
        status: 'slaughtered',
        occasionRequestId: 'request-1',
      });
      expect(kit.earnings.entries).toEqual([]);
    }
  });

  it("keeps a linked animal slaughtered and the vendor's credit and deposit when the occasion order is cancelled after slaughter, once (P5A2-1, H1)", async () => {
    const { kit, follow, seedLinked } = setup(KIT.now);
    const animal = await seedLinked();
    await follow.execute({ orderId: 'order-1', to: 'cancelled' });
    await follow.execute({ orderId: 'order-1', to: 'cancelled' });
    expect((await kit.animals.findById(animal.id))?.status).toBe('slaughtered');
    expect(
      kit.earnings.entries.map((e) => [e.referenceType, e.grossHalalas]),
    ).toEqual([
      ['visit-fee-credit', 3_000],
      ['animal-deposit', 50_000],
    ]);
  });

  it('leaves a linked animal to the occasion when its order is cancelled before slaughter, and ignores one linked to another request', async () => {
    const { kit, follow, seedLinked, order } = setup();
    const animal = await seedLinked();
    await follow.execute({ orderId: 'order-1', to: 'cancelled' });
    expect((await kit.animals.findById(animal.id))?.status).toBe(
      'linked_occasion',
    );
    Object.assign(order, { occasionRequestId: 'request-2' });
    await follow.execute({ orderId: 'order-1', to: 'delivered' });
    expect((await kit.animals.findById(animal.id))?.status).toBe(
      'linked_occasion',
    );
  });
});
