import { InMemoryAdhaOrderRepository } from '../domain/fakes/in-memory-adha-order.repository.fake';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import type { Order } from '../domain/order.type';
import { ReleaseCancelledAdhaOrdersUseCase } from './release-cancelled-adha-orders.use-case';

describe('ReleaseCancelledAdhaOrdersUseCase', () => {
  it('clears the slot of the cancelled orders of those slots only', async () => {
    const placed = new InMemoryOrderRepository();
    const adha = new InMemoryAdhaOrderRepository();
    const add = async (number: string, changes: Partial<Order>) => {
      const order = await placeTestOrder(placed, {
        number,
        at: new Date('2027-05-01T09:00:00.000Z'),
      });
      adha.orders.push({ ...order, orderType: 'adha', ...changes });
    };
    await add('JZ-CANCELLED', { status: 'cancelled', adhaSlotId: 'slot-1' });
    await add('JZ-LIVE', { status: 'confirmed', adhaSlotId: 'slot-1' });
    await add('JZ-OTHER', { status: 'cancelled', adhaSlotId: 'slot-2' });

    const released = await new ReleaseCancelledAdhaOrdersUseCase(adha).execute([
      'slot-1',
    ]);

    expect(released).toBe(1);
    expect(
      adha.orders.map((order) => [order.number, order.adhaSlotId]),
    ).toEqual([
      ['JZ-CANCELLED', null],
      ['JZ-LIVE', 'slot-1'],
      ['JZ-OTHER', 'slot-2'],
    ]);
    await expect(
      new ReleaseCancelledAdhaOrdersUseCase(adha).execute([]),
    ).resolves.toBe(0);
  });
});
