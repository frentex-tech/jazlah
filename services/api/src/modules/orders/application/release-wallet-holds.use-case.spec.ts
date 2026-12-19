import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { ReleaseWalletHoldsUseCase } from './release-wallet-holds.use-case';

const NOW = new Date('2026-12-01T09:00:00Z');

async function place(
  orders: InMemoryOrderRepository,
  n: number,
  expiresAt: Date,
  walletHalalas: number,
) {
  const order = await placeTestOrder(orders, {
    number: `JZ-261201-000${n}`,
    status: 'pending_payment',
    paymentMethod: 'card',
    at: new Date('2026-12-01T08:00:00Z'),
  });
  const index = orders.saved.findIndex((saved) => saved.id === order.id);
  orders.saved[index] = {
    ...order,
    expiresAt,
    wallet: Money.of(walletHalalas),
  };
  return order.id;
}

describe('ReleaseWalletHoldsUseCase', () => {
  it('expires only overdue unpaid orders still holding a wallet part, up to the limit', async () => {
    const orders = new InMemoryOrderRepository();
    const overdue = await place(
      orders,
      1,
      new Date('2026-12-01T08:15:00Z'),
      500,
    );
    await place(orders, 2, new Date('2026-12-01T08:15:00Z'), 0);
    await place(orders, 3, new Date('2026-12-01T09:15:00Z'), 500);
    const expired: string[] = [];
    const useCase = new ReleaseWalletHoldsUseCase(orders, new FixedClock(NOW), {
      execute: (id) => {
        expired.push(id);
        return Promise.resolve(null);
      },
    });

    expect(await useCase.execute(100)).toBe(1);
    expect(expired).toEqual([overdue]);
    expect(await useCase.execute(0)).toBe(0);
  });
});
