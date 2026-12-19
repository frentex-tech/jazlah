import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { PaymentAttempt } from '@modules/payments';
import { InMemoryOrderWallet } from '../domain/fakes/in-memory-order-wallet.fake';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import type { OrderStatus } from '../domain/order-status.type';
import { ExpireOrderUseCase } from './expire-order.use-case';
import { RestoreOrderWalletPartUseCase } from './restore-order-wallet-part.use-case';

const PLACED = new Date('2026-12-01T08:00:00Z');
const DEADLINE = new Date('2026-12-01T08:15:00Z');

async function setUp(status: OrderStatus, now: Date) {
  const orders = new InMemoryOrderRepository();
  const order = await placeTestOrder(orders, {
    number: 'JZ-261201-0001',
    status,
    paymentMethod: 'card',
    at: PLACED,
  });
  orders.saved[0] = { ...order, expiresAt: DEADLINE, wallet: Money.of(500) };
  const wallet = new InMemoryOrderWallet();
  const transactions = { run: <T>(work: () => Promise<T>) => work() };
  let payment: PaymentAttempt = {
    id: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    orderId: order.id,
    charityContributionId: null,
    provider: 'fake',
    method: 'card',
    amount: Money.of(1999),
    status: 'initiated',
    providerRef: 'ref-1',
    redirectUrl: 'http://localhost/pay',
    createdAt: PLACED,
  };
  const transitions: { id: string; to: OrderStatus; actor: string }[] = [];
  const useCase = new ExpireOrderUseCase(
    orders,
    {
      latest: () => Promise.resolve(payment),
      lockForWrite: () => Promise.resolve(payment),
      move: (_payment, to) => {
        payment = { ...payment, status: to };
        return Promise.resolve();
      },
    },
    new FixedClock(now),
    transactions,
    {
      execute: (id, to, actor) => {
        transitions.push({ id, to, actor: actor.type });
        return orders.transition({
          orderId: id,
          from: status,
          to,
          actorType: actor.type,
          actorId: null,
          note: null,
          at: now,
        });
      },
    },
    new RestoreOrderWalletPartUseCase(orders, wallet, transactions),
  );
  return {
    useCase,
    order,
    orders,
    wallet,
    transitions,
    payment: () => payment,
  };
}

describe('ExpireOrderUseCase', () => {
  it('cancels an unpaid order past its deadline through the system rule and closes its open attempt', async () => {
    const { useCase, order, transitions, payment } = await setUp(
      'pending_payment',
      new Date('2026-12-01T08:15:00.001Z'),
    );
    await expect(useCase.execute(order.id)).resolves.toMatchObject({
      status: 'cancelled',
    });
    expect(transitions).toEqual([
      { id: order.id, to: 'cancelled', actor: 'system' },
    ]);
    expect(payment().status).toBe('cancelled');
  });

  it('gives back the wallet part of an expired order once', async () => {
    const { useCase, order, orders, wallet } = await setUp(
      'pending_payment',
      new Date('2026-12-01T08:15:00.001Z'),
    );

    await useCase.execute(order.id);
    await useCase.execute(order.id);

    expect(wallet.moves.map((move) => move.amount.halalas)).toEqual([500]);
    expect(orders.saved[0]?.walletRestored.halalas).toBe(500);
  });

  it('leaves an unpaid order alone at its deadline', async () => {
    const { useCase, order, transitions, payment, wallet } = await setUp(
      'pending_payment',
      DEADLINE,
    );
    await expect(useCase.execute(order.id)).resolves.toMatchObject({
      status: 'pending_payment',
    });
    expect(transitions).toEqual([]);
    expect(payment().status).toBe('initiated');
    expect(wallet.moves).toEqual([]);
  });

  it('leaves an order that is no longer waiting for payment alone', async () => {
    const { useCase, order, transitions } = await setUp(
      'confirmed',
      new Date('2026-12-01T09:00:00Z'),
    );
    await expect(useCase.execute(order.id)).resolves.toMatchObject({
      status: 'confirmed',
    });
    expect(transitions).toEqual([]);
  });

  it('answers null for an order of another vendor', async () => {
    const { useCase, order, transitions } = await setUp(
      'pending_payment',
      new Date('2026-12-01T09:00:00Z'),
    );
    await expect(useCase.execute(order.id, 'vendor-2')).resolves.toBeNull();
    expect(transitions).toEqual([]);
  });
});
