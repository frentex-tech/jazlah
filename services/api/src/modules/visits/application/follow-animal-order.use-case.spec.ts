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
  );
  const seedScheduled = () =>
    seedAnimal(kit.animals, (a) =>
      ReservedAnimalStateMachine.schedule(
        ReservedAnimalStateMachine.depositCaptured(a, 'mada', KIT.now),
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
});
