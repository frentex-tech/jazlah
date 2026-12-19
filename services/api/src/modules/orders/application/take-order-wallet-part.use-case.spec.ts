import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { InMemoryOrderWallet } from '../domain/fakes/in-memory-order-wallet.fake';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { TakeOrderWalletPartUseCase } from './take-order-wallet-part.use-case';

async function setUp() {
  const orders = new InMemoryOrderRepository();
  const wallet = new InMemoryOrderWallet();
  wallet.balances.set('user-1', Money.of(5_000));
  const order = await placeTestOrder(orders, {
    number: 'JZ-261201-0001',
    status: 'pending_payment',
    paymentMethod: 'card',
    at: new Date('2026-12-01T08:00:00Z'),
  });
  return {
    orders,
    wallet,
    order,
    useCase: new TakeOrderWalletPartUseCase(orders, wallet),
  };
}

describe('TakeOrderWalletPartUseCase', () => {
  it('takes the part from the wallet and records it on the order', async () => {
    const { useCase, order, wallet } = await setUp();

    const updated = await useCase.execute(order, Money.of(3_000), 'key-1');

    expect(updated.wallet.halalas).toBe(3_000);
    expect(wallet.balanceOf('user-1').halalas).toBe(2_000);
    expect(wallet.moves[0]).toMatchObject({
      orderId: order.id,
      reference: `take:${order.id}:key-1`,
    });
  });

  it('adds a second attempt to what the order already took', async () => {
    const { useCase, order } = await setUp();
    const first = await useCase.execute(order, Money.of(1_000), 'key-1');

    const second = await useCase.execute(first, Money.of(500), 'key-2');

    expect(second.wallet.halalas).toBe(1_500);
  });

  it('takes nothing for zero', async () => {
    const { useCase, order, wallet } = await setUp();

    expect(await useCase.execute(order, Money.zero(), 'key-1')).toBe(order);
    expect(wallet.moves).toEqual([]);
  });

  it('passes WALLET_INSUFFICIENT on, recording nothing on the order', async () => {
    const { useCase, order, orders } = await setUp();

    const error = await useCase
      .execute(order, Money.of(5_001), 'key-1')
      .catch((e: unknown) => e);

    expect((error as AppError).code).toBe(ErrorCode.WALLET_INSUFFICIENT);
    expect(orders.saved[0]?.wallet.halalas).toBe(0);
  });
});
