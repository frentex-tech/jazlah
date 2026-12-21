import { Money } from '@common/money/money';
import type { Order } from '../domain/order.type';
import type { OrderRefund } from '../domain/order-refund.type';
import { ReadOrderCancellationUseCase } from './read-order-cancellation.use-case';

it('reads canCancel, the refunds and what is refundable of the order through the port', async () => {
  const refund: OrderRefund = {
    id: 'r1',
    amount: Money.of(100),
    destination: 'wallet',
    status: 'succeeded',
    reason: 'changed_mind',
    createdAt: new Date('2026-12-20T09:00:00Z'),
    overdue: false,
  };
  const useCase = new ReadOrderCancellationUseCase({
    canCancel: (order, actor) =>
      Promise.resolve(order.status === 'preparing' && actor === 'admin'),
    refundsOf: (orderId) => Promise.resolve(orderId === 'o1' ? [refund] : []),
    refundableOf: () =>
      Promise.resolve({ total: Money.of(900), card: Money.of(500) }),
    refundPendingAmong: () => Promise.resolve([]),
  });
  expect(
    await useCase.execute({ id: 'o1', status: 'preparing' } as Order, 'admin'),
  ).toEqual({
    canCancel: true,
    refunds: [refund],
    refundable: { total: Money.of(900), card: Money.of(500) },
  });
});
