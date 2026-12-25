import { AppError } from '@common/errors/app-error';
import type { CheckoutDay, SchedulingService } from '@modules/scheduling';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import type { Order } from '../domain/order.type';
import { ListRescheduleDaysUseCase } from './list-reschedule-days.use-case';

const CURRENT = '2026-12-08';
const WINDOW = { start: '10:00', end: '14:00' };
const DAYS: CheckoutDay[] = [
  {
    date: '2026-12-07',
    isAvailable: true,
    reason: null,
    window: WINDOW,
    label: null,
    hijriDay: null,
    slots: null,
  },
  {
    date: CURRENT,
    isAvailable: true,
    reason: null,
    window: WINDOW,
    label: null,
    hijriDay: null,
    slots: null,
  },
  {
    date: '2026-12-09',
    isAvailable: false,
    reason: 'FULL',
    window: null,
    label: null,
    hijriDay: null,
    slots: null,
  },
];

async function build(change: Partial<Order> = {}) {
  const orders = new InMemoryOrderRepository();
  const placed = await placeTestOrder(orders, {
    number: 'JZ-261128-0002',
    status: 'ready',
    fulfilmentDate: CURRENT,
    at: new Date('2026-11-28T12:00:00.000Z'),
  });
  const order: Order = { ...placed, fulfilment: 'delivery', ...change };
  orders.saved[0] = order;
  const scheduling: Pick<SchedulingService, 'availableDays'> = {
    availableDays: jest.fn(() => Promise.resolve(DAYS)),
  };
  return {
    order,
    scheduling,
    useCase: new ListRescheduleDaysUseCase(orders, scheduling),
  };
}

describe('ListRescheduleDaysUseCase', () => {
  it('answers the scheduling days of the order without its current day', async () => {
    const kit = await build();
    await expect(kit.useCase.execute(kit.order.id)).resolves.toEqual([
      DAYS[0],
      DAYS[2],
    ]);
    expect(kit.scheduling.availableDays).toHaveBeenCalledWith({
      vendorId: kit.order.vendorId,
      method: 'delivery',
      orderTypes: [kit.order.orderType],
    });
  });

  it('keeps an Adha order’s own day (another slot is a move) and asks for its carcasses as a reschedule (#131)', async () => {
    const kit = await build({
      orderType: 'adha',
      adhaSlotId: 'slot-1',
      carcasses: 2,
    });
    await expect(kit.useCase.execute(kit.order.id)).resolves.toEqual(DAYS);
    expect(kit.scheduling.availableDays).toHaveBeenCalledWith({
      vendorId: kit.order.vendorId,
      method: 'delivery',
      orderTypes: ['adha'],
      adha: {
        carcasses: 2,
        lines: [{ lineId: 'item-1', cuttingStyleId: null, cooked: false }],
        rescheduling: true,
      },
    });
  });

  it('asks for the strictest rules of a mixed order', async () => {
    const kit = await build({ orderType: 'mixed' });
    await kit.useCase.execute(kit.order.id);
    expect(kit.scheduling.availableDays).toHaveBeenCalledWith(
      expect.objectContaining({
        orderTypes: ['ready_meat', 'carcass', 'cooked', 'occasion'],
      }),
    );
  });

  it.each([[{ status: 'delivered' }], [{ fulfilment: 'pickup' }]] as const)(
    'refuses an order that cannot move (%j)',
    async (change) => {
      const kit = await build(change);
      await expect(kit.useCase.execute(kit.order.id)).rejects.toMatchObject({
        code: 'ORDER_NOT_RESCHEDULABLE',
      });
      expect(kit.scheduling.availableDays).not.toHaveBeenCalled();
    },
  );

  it('answers NOT_FOUND for an unknown order', async () => {
    const kit = await build();
    await expect(kit.useCase.execute('missing')).rejects.toBeInstanceOf(
      AppError,
    );
    await expect(kit.useCase.execute('missing')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
