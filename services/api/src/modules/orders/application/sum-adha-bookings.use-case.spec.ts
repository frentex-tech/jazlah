import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAdhaOrderRepository } from '../domain/fakes/in-memory-adha-order.repository.fake';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import type { Order } from '../domain/order.type';
import { SumAdhaBookingsUseCase } from './sum-adha-bookings.use-case';

const NOW = new Date('2027-05-10T09:00:00.000Z');

describe('SumAdhaBookingsUseCase', () => {
  async function setUp() {
    const placed = new InMemoryOrderRepository();
    const adha = new InMemoryAdhaOrderRepository();
    const add = async (
      number: string,
      changes: Partial<Order>,
      quantity = 1,
    ) => {
      const order = await placeTestOrder(placed, {
        number,
        at: new Date('2027-05-01T09:00:00.000Z'),
      });
      adha.orders.push({
        ...order,
        adhaSlotId: 'slot-1',
        orderType: 'adha',
        items: order.items.map((item) => ({ ...item, quantity })),
        ...changes,
      });
    };
    await add('JZ-PAID', { status: 'confirmed' }, 2);
    await add('JZ-OTHER-VENDOR', { vendorId: 'vendor-2' });
    await add('JZ-UNPAID', {
      status: 'pending_payment',
      expiresAt: new Date(NOW.getTime() + 1),
    });
    await add('JZ-EXPIRED', {
      status: 'pending_payment',
      expiresAt: new Date(NOW.getTime() - 1),
    });
    await add('JZ-CANCELLED', { status: 'cancelled' });
    await add('JZ-OTHER-SLOT', { adhaSlotId: 'slot-2' });
    await add('JZ-NOT-ADHA', { adhaSlotId: null });
    return new SumAdhaBookingsUseCase(adha, new FixedClock(NOW));
  }

  it('counts carcasses of live orders by slot, vendor and product; cancelled and expired unpaid ones are released', async () => {
    const useCase = await setUp();

    const sums = await useCase.execute({ slotIds: ['slot-1'] });

    expect(sums).toEqual(
      expect.arrayContaining([
        {
          slotId: 'slot-1',
          vendorId: 'vendor-1',
          productId: 'p1',
          carcasses: 3,
        },
        {
          slotId: 'slot-1',
          vendorId: 'vendor-2',
          productId: 'p1',
          carcasses: 1,
        },
      ]),
    );
    expect(sums).toHaveLength(2);
  });

  it('narrows to one vendor', async () => {
    const useCase = await setUp();

    expect(
      await useCase.execute({ slotIds: ['slot-1'], vendorId: 'vendor-2' }),
    ).toEqual([
      { slotId: 'slot-1', vendorId: 'vendor-2', productId: 'p1', carcasses: 1 },
    ]);
  });
});
