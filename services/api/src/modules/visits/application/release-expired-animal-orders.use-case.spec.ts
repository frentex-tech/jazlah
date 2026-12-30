import { Money } from '@common/money/money';
import type { Order } from '@modules/orders';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import { FollowAnimalOrderUseCase } from './follow-animal-order.use-case';
import { ReleaseExpiredAnimalOrdersUseCase } from './release-expired-animal-orders.use-case';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

const PAST = new Date(KIT.now.getTime() - 60_000);
const LATER = new Date(KIT.now.getTime() + 60_000);

function setup(expiredTo: 'cancelled' | 'pending_payment' = 'cancelled') {
  const kit = reservedAnimalsKit();
  const expired: string[] = [];
  const follow = new FollowAnimalOrderUseCase(
    kit.animals,
    // a unit test's partial double: the use case reads `slaughteredAt`
    { execute: () => Promise.resolve({ slaughteredAt: null } as Order) },
    kit.transactions,
    kit.clock,
    kit.earnings,
  );
  const release = new ReleaseExpiredAnimalOrdersUseCase(
    kit.orders,
    {
      execute: (id) => {
        expired.push(id);
        // a unit test's partial double: the use case reads `status`
        return Promise.resolve({ id, status: expiredTo } as Order);
      },
    },
    follow,
    kit.animals,
    kit.clock,
  );
  const seedScheduled = (orderId: string, expiresAt: Date | null) => {
    kit.orders.orders.push({
      id: orderId,
      number: 'JZ-1',
      status: 'pending_payment',
      fulfilmentDate: '2026-12-30',
      expiresAt,
    });
    return seedAnimal(kit.animals, (a) =>
      ReservedAnimalStateMachine.schedule(
        ReservedAnimalStateMachine.depositCaptured(
          { ...a, visitFeeCredit: Money.of(0) },
          'mada',
          KIT.now,
        ),
        orderId,
        KIT.now,
      ),
    );
  };
  return { kit, release, expired, seedScheduled };
}

describe('ReleaseExpiredAnimalOrdersUseCase', () => {
  it('expires an order past its window and gives the animal back to deposit_paid', async () => {
    const t = setup();
    const animal = await t.seedScheduled('order-1', PAST);

    const [after] = await t.release.execute([animal]);

    expect(t.expired).toEqual(['order-1']);
    expect(after?.status).toBe('deposit_paid');
    expect((await t.kit.animals.findById(animal.id))?.status).toBe(
      'deposit_paid',
    );
  });

  it('leaves an order still in its window alone, without locking it', async () => {
    const t = setup();
    const animal = await t.seedScheduled('order-1', LATER);

    const [after] = await t.release.execute([animal]);

    expect(t.expired).toEqual([]);
    expect(after).toBe(animal);
  });

  it('keeps the animal scheduled when the expiry leaves the order open (paid meanwhile)', async () => {
    const t = setup('pending_payment');
    const animal = await t.seedScheduled('order-1', PAST);

    const [after] = await t.release.execute([animal]);

    expect(t.expired).toEqual(['order-1']);
    expect(after?.status).toBe('scheduled');
  });

  it('reads no order for animals that are not scheduled', async () => {
    const t = setup();
    const animal = await seedAnimal(t.kit.animals);

    expect(await t.release.execute([animal])).toEqual([animal]);
    expect(t.expired).toEqual([]);
  });

  it('is safe twice: the second call changes nothing', async () => {
    const t = setup();
    const animal = await t.seedScheduled('order-1', PAST);

    const [first] = await t.release.execute([animal]);
    const [second] = await t.release.execute([first ?? animal]);

    expect(second?.status).toBe('deposit_paid');
    expect(t.expired).toEqual(['order-1']);
  });
});
