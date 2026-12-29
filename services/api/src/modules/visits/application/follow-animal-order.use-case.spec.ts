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
  const follow = new FollowAnimalOrderUseCase(
    kit.animals,
    // a unit test's partial double: the use case reads `slaughteredAt`
    { execute: () => Promise.resolve({ slaughteredAt } as Order) },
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
  return { kit, follow, seedScheduled };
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
});
