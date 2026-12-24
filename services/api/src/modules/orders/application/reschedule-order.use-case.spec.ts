import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CapacityRequest } from '@modules/scheduling';
import type { SchedulingService } from '@modules/scheduling';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import type { Order } from '../domain/order.type';
import { ORDER_STATUSES } from '../domain/order-statuses.constants';
import { RescheduleOrderUseCase } from './reschedule-order.use-case';

const OLD_DAY = '2026-12-08';
const WINDOW = { start: '10:00', end: '14:00' };

async function build() {
  const orders = new InMemoryOrderRepository();
  const placed = await placeTestOrder(orders, {
    number: 'JZ-261128-0001',
    status: 'ready',
    fulfilmentDate: OLD_DAY,
    at: new Date('2026-11-28T12:00:00.000Z'),
  });
  const order: Order = { ...placed, fulfilment: 'delivery', carcasses: 2 };
  orders.saved[0] = order;
  const locks: { operation: string; request: CapacityRequest }[] = [];
  const expired: [string, string][] = [];
  const scheduling: Pick<SchedulingService, 'assertDayAvailable'> = {
    assertDayAvailable: jest.fn((_, date) =>
      Promise.resolve({
        date,
        isAvailable: true,
        reason: null,
        window: WINDOW,
        label: null,
        hijriDay: null,
        slots: null,
      }),
    ),
  };
  const capacity = {
    release: jest.fn((request: CapacityRequest) => {
      locks.push({ operation: 'release', request });
      return Promise.resolve();
    }),
    reserve: jest.fn((request: CapacityRequest) => {
      locks.push({ operation: 'reserve', request });
      return Promise.resolve();
    }),
  };
  return {
    orders,
    order,
    locks,
    capacity,
    scheduling,
    expired,
    useCase: new RescheduleOrderUseCase(orders, capacity, scheduling, {
      execute: (vendorId: string, date: string) => {
        expired.push([vendorId, date]);
        return Promise.resolve();
      },
    }),
  };
}

describe('RescheduleOrderUseCase', () => {
  it.each(['ready', 'delivery_failed'] as const)(
    'reschedules a %s delivery, preserving money and changing the window',
    async (status) => {
      const kit = await build();
      const order = { ...kit.order, status };
      kit.orders.saved[0] = order;
      const changed = await kit.useCase.execute(order, '2026-12-09');
      expect(changed).toEqual({
        ...order,
        fulfilmentDate: '2026-12-09',
        window: WINDOW,
      });
      expect(kit.locks).toEqual([
        {
          operation: 'release',
          request: { vendorId: order.vendorId, date: OLD_DAY, carcasses: 2 },
        },
        {
          operation: 'reserve',
          request: {
            vendorId: order.vendorId,
            date: '2026-12-09',
            carcasses: 2,
          },
        },
      ]);
      expect(kit.scheduling.assertDayAvailable).toHaveBeenCalledWith(
        {
          vendorId: order.vendorId,
          method: 'delivery',
          orderTypes: ['ready_meat'],
        },
        '2026-12-09',
        null,
      );
      // The target day's expired unpaid orders are released first, as placing does.
      expect(kit.expired).toEqual([[order.vendorId, '2026-12-09']]);
    },
  );

  it('refuses a slot for an order that is not Adha: ADHA_SLOT_REQUIRED notAdhaCart, before RESCHEDULE_SAME_DAY (#131)', async () => {
    const kit = await build();

    await expect(
      kit.useCase.execute(kit.order, OLD_DAY, 'slot-am'),
    ).rejects.toMatchObject({
      code: ErrorCode.ADHA_SLOT_REQUIRED,
      details: { reason: 'notAdhaCart' },
    });
    expect(kit.locks).toEqual([]);
    expect(kit.expired).toEqual([]);
  });

  it('moves an Adha order from its slot to another of a season day, its window the slot’s, never touching a day (#131)', async () => {
    const kit = await build();
    const order = {
      ...kit.order,
      orderType: 'adha' as const,
      adhaSlotId: 'slot-am',
    };
    kit.orders.saved[0] = order;

    const changed = await kit.useCase.execute(order, OLD_DAY, 'slot-pm');

    expect(changed).toMatchObject({
      fulfilmentDate: OLD_DAY,
      adhaSlotId: 'slot-pm',
      window: WINDOW,
    });
    expect(kit.locks).toEqual([
      {
        operation: 'release',
        request: {
          vendorId: order.vendorId,
          date: OLD_DAY,
          carcasses: 2,
          adhaSlotId: 'slot-am',
        },
      },
      {
        operation: 'reserve',
        request: {
          vendorId: order.vendorId,
          date: OLD_DAY,
          carcasses: 2,
          adhaSlotId: 'slot-pm',
        },
      },
    ]);
    expect(kit.scheduling.assertDayAvailable).toHaveBeenCalledWith(
      {
        vendorId: order.vendorId,
        method: 'delivery',
        orderTypes: ['adha'],
        adha: {
          carcasses: 2,
          lines: [{ lineId: 'item-1', cuttingStyleId: null, cooked: false }],
          rescheduling: true,
        },
      },
      OLD_DAY,
      'slot-pm',
    );
  });

  it('refuses an Adha order’s own slot: RESCHEDULE_SAME_DAY (#131)', async () => {
    const kit = await build();
    const order = {
      ...kit.order,
      orderType: 'adha' as const,
      adhaSlotId: 'slot-am',
    };

    await expect(
      kit.useCase.execute(order, '2026-12-09', 'slot-am'),
    ).rejects.toMatchObject({ code: ErrorCode.RESCHEDULE_SAME_DAY });
    expect(kit.locks).toEqual([]);
  });

  it('takes capacity locks in date order when moving to an earlier day', async () => {
    const kit = await build();
    await kit.useCase.execute(kit.order, '2026-12-07');
    expect(
      kit.locks.map(({ operation, request }) => [operation, request.date]),
    ).toEqual([
      ['reserve', '2026-12-07'],
      ['release', OLD_DAY],
    ]);
  });

  it.each(
    ORDER_STATUSES.filter(
      (status) => status !== 'ready' && status !== 'delivery_failed',
    ),
  )('refuses %s without writing capacity or the order', async (status) => {
    const kit = await build();
    await expect(
      kit.useCase.execute({ ...kit.order, status }, '2026-12-09'),
    ).rejects.toMatchObject({
      code: ErrorCode.ORDER_NOT_RESCHEDULABLE,
      details: { status, fulfilment: 'delivery' },
    });
    expect(kit.locks).toEqual([]);
    expect(kit.scheduling.assertDayAvailable).not.toHaveBeenCalled();
    expect(await kit.orders.findById(kit.order.id)).toEqual(kit.order);
  });

  it('refuses pickup and same-day requests, each with its own code, before checking scheduling (QA6 H-9)', async () => {
    const kit = await build();
    await expect(
      kit.useCase.execute({ ...kit.order, fulfilment: 'pickup' }, '2026-12-09'),
    ).rejects.toMatchObject({
      code: ErrorCode.ORDER_NOT_RESCHEDULABLE,
      details: { status: kit.order.status, fulfilment: 'pickup' },
    });
    await expect(kit.useCase.execute(kit.order, OLD_DAY)).rejects.toMatchObject(
      { code: ErrorCode.RESCHEDULE_SAME_DAY },
    );
    expect(kit.locks).toEqual([]);
    expect(kit.scheduling.assertDayAvailable).not.toHaveBeenCalled();
  });

  it('preserves the order and capacity if the new day is unavailable', async () => {
    const kit = await build();
    const failure = new AppError(ErrorCode.DAY_NOT_AVAILABLE);
    jest.spyOn(kit.scheduling, 'assertDayAvailable').mockRejectedValue(failure);
    await expect(kit.useCase.execute(kit.order, '2026-12-09')).rejects.toBe(
      failure,
    );
    expect(kit.locks).toEqual([]);
    expect(await kit.orders.findById(kit.order.id)).toEqual(kit.order);
  });

  it('does not persist a new day when capacity reservation fails', async () => {
    const kit = await build();
    const failure = new AppError(ErrorCode.DAY_FULL);
    kit.capacity.reserve.mockRejectedValue(failure);
    await expect(kit.useCase.execute(kit.order, '2026-12-09')).rejects.toBe(
      failure,
    );
    expect(await kit.orders.findById(kit.order.id)).toEqual(kit.order);
  });

  it('checks the strictest scheduling rules for mixed orders', async () => {
    const kit = await build();
    await kit.useCase.execute(
      { ...kit.order, orderType: 'mixed' },
      '2026-12-09',
    );
    expect(kit.scheduling.assertDayAvailable).toHaveBeenCalledWith(
      {
        vendorId: kit.order.vendorId,
        method: 'delivery',
        orderTypes: ['ready_meat', 'carcass', 'cooked', 'occasion'],
      },
      '2026-12-09',
      null,
    );
  });
});
