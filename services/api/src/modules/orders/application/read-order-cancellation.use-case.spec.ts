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
    actorId: null,
    overdue: false,
  };
  const adha = {
    slotId: 'slot-1',
    slotStart: '07:00',
    slotEnd: '11:00',
    cancelHoursBefore: 48,
    cancelUntil: new Date('2027-05-14T04:00:00.000Z'),
  };
  const useCase = new ReadOrderCancellationUseCase(
    {
      canCancel: (order, actor) =>
        Promise.resolve(order.status === 'preparing' && actor === 'admin'),
      refundsOf: (orderId) => Promise.resolve(orderId === 'o1' ? [refund] : []),
      refundableOf: () =>
        Promise.resolve({ total: Money.of(900), card: Money.of(500) }),
    },
    { execute: () => Promise.resolve(adha) },
  );
  expect(
    await useCase.execute(
      { id: 'o1', status: 'preparing', adhaSlotId: 'slot-1' } as Order,
      'admin',
    ),
  ).toEqual({
    canCancel: true,
    refunds: [refund],
    refundable: { total: Money.of(900), card: Money.of(500) },
    adha,
  });
});
