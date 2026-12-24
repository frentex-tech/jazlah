import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAdhaOrderRepository } from '../domain/fakes/in-memory-adha-order.repository.fake';
import { InMemoryOrderRefundTotals } from '../domain/fakes/in-memory-order-refund-totals.fake';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { ListAdhaOrdersUseCase } from './list-adha-orders.use-case';

const NOW = new Date('2027-05-10T09:00:00.000Z');

describe('ListAdhaOrdersUseCase', () => {
  it('lists the live orders of the slots with what was refunded, the wallet part given back included', async () => {
    const placed = new InMemoryOrderRepository();
    const adha = new InMemoryAdhaOrderRepository();
    const at = new Date('2027-05-01T09:00:00.000Z');
    const paid = await placeTestOrder(placed, { number: 'JZ-1', at });
    const expired = await placeTestOrder(placed, { number: 'JZ-2', at });
    adha.orders.push(
      {
        ...paid,
        adhaSlotId: 'slot-1',
        walletGivenBack: Money.of(500),
      },
      {
        ...expired,
        adhaSlotId: 'slot-1',
        status: 'pending_payment',
        expiresAt: new Date(NOW.getTime() - 1),
      },
    );
    const refunds = new InMemoryOrderRefundTotals();
    refunds.refunded.set(paid.id, 1000);
    const useCase = new ListAdhaOrdersUseCase(
      adha,
      refunds,
      new FixedClock(NOW),
    );

    const orders = await useCase.execute({ slotIds: ['slot-1'] });

    expect(orders.map((order) => order.number)).toEqual(['JZ-1']);
    expect(orders[0].refunded.halalas).toBe(1500);
  });

  it('asks for no refunds without orders', async () => {
    const refunds = new InMemoryOrderRefundTotals();
    const useCase = new ListAdhaOrdersUseCase(
      new InMemoryAdhaOrderRepository(),
      refunds,
      new FixedClock(NOW),
    );

    expect(await useCase.execute({ slotIds: ['slot-1'] })).toEqual([]);
    expect(refunds.asked).toEqual([]);
  });
});
