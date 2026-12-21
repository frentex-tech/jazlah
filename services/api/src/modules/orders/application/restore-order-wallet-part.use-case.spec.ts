import { Money } from '@common/money/money';
import { InMemoryOrderWallet } from '../domain/fakes/in-memory-order-wallet.fake';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { RestoreOrderWalletPartUseCase } from './restore-order-wallet-part.use-case';

async function setUp(walletHalalas: number, restoredHalalas = 0) {
  const orders = new InMemoryOrderRepository();
  const wallet = new InMemoryOrderWallet();
  const order = await placeTestOrder(orders, {
    number: 'JZ-261201-0001',
    status: 'pending_payment',
    paymentMethod: 'card',
    at: new Date('2026-12-01T08:00:00Z'),
  });
  orders.saved[0] = {
    ...order,
    wallet: Money.of(walletHalalas),
    walletRestored: Money.of(restoredHalalas),
  };
  return {
    orders,
    wallet,
    order,
    useCase: new RestoreOrderWalletPartUseCase(orders, wallet, {
      run: <T>(work: () => Promise<T>) => work(),
    }),
  };
}

describe('RestoreOrderWalletPartUseCase', () => {
  it('gives back what the order holds and records it', async () => {
    const { useCase, order, wallet } = await setUp(3_000);

    const updated = await useCase.execute(order.id);

    expect(updated?.walletRestored.halalas).toBe(3_000);
    expect(wallet.balanceOf('user-1').halalas).toBe(3_000);
  });

  it('keeps a pending order’s give-back out of walletGivenBack: it never paid (QA R-M-1)', async () => {
    const { useCase, order } = await setUp(3_000);

    const updated = await useCase.execute(order.id);

    expect(updated?.walletGivenBack.halalas).toBe(0);
  });

  it('records what a paid order gives back (a reject, a return) as walletGivenBack, after an earlier declined attempt (QA R-M-1)', async () => {
    // 3,000 came back from a declined attempt; the paid retry took 2,000 more.
    const { useCase, order, orders } = await setUp(5_000, 3_000);
    orders.saved[0] = { ...orders.saved[0], status: 'confirmed' };

    const updated = await useCase.execute(order.id);

    expect(updated?.walletRestored.halalas).toBe(5_000);
    expect(updated?.walletGivenBack.halalas).toBe(2_000);
  });

  it('gives back once, however often it is called', async () => {
    const { useCase, order, wallet } = await setUp(3_000);

    await useCase.execute(order.id);
    await useCase.execute(order.id);

    expect(wallet.moves).toHaveLength(1);
  });

  it('gives back only the part taken since the last restore', async () => {
    const { useCase, order, wallet } = await setUp(5_000, 3_000);

    await useCase.execute(order.id);

    expect(wallet.moves.map((move) => move.amount.halalas)).toEqual([2_000]);
  });

  it('does nothing for an order that holds nothing, or none at all', async () => {
    const { useCase, order, wallet } = await setUp(0);

    await useCase.execute(order.id);

    expect(await useCase.execute('unknown')).toBeNull();
    expect(wallet.moves).toEqual([]);
  });
});
