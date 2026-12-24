import { ErrorCode } from '@common/errors/error-code.enum';
import type { Order } from '@modules/orders';
import type { CheckoutDay } from '@modules/scheduling';
import { buildCookingKit } from './cooking-test-kit.fake';
import { cookingTestOrder } from './cooking-test-order.fake';
import { ListCookingJobRescheduleDaysUseCase } from './list-cooking-job-reschedule-days.use-case';

const k1 = { id: 'k1', name: { ar: 'م', en: 'K' } };

function day(date: string, isAvailable = true): CheckoutDay {
  return {
    date,
    isAvailable,
    reason: isAvailable ? null : 'CLOSED',
    window: null,
    label: null,
    hijriDay: null,
    slots: null,
  };
}

function setUp(order: Partial<Order> = {}) {
  const kit = buildCookingKit();
  kit.jobs.seed({
    id: 'job-1',
    orderId: 'order-1',
    kitchen: k1,
    items: [kit.item()],
  });
  const requests: unknown[] = [];
  const useCase = new ListCookingJobRescheduleDaysUseCase(
    kit.jobs,
    {
      execute: (_orderId: string, requestOf?: (o: Order) => unknown) => {
        requests.push(requestOf?.(cookingTestOrder(order)));
        return Promise.resolve([
          day('2026-12-25'),
          day('2026-12-26'),
          day('2026-12-27', false),
        ]);
      },
    },
    {
      // Only the 25th has a fitting kitchen.
      daysWithKitchen: ({ dates }) =>
        Promise.resolve(new Set(dates.filter((d) => d === '2026-12-25'))),
    },
  );
  return { ...kit, requests, useCase };
}

describe('ListCookingJobRescheduleDaysUseCase', () => {
  it('marks an open day with no fitting kitchen FULL, with the reschedule’s request', async () => {
    const { useCase, requests } = setUp();

    const days = await useCase.execute('job-1');

    expect(days.map((d) => [d.date, d.isAvailable, d.reason])).toEqual([
      ['2026-12-25', true, null],
      ['2026-12-26', false, 'FULL'],
      ['2026-12-27', false, 'CLOSED'],
    ]);
    expect(requests).toEqual([
      { vendorId: 'vendor-1', method: 'delivery', orderTypes: ['cooked'] },
    ]);
  });

  it('asks an Adha order’s days with the season’s request', async () => {
    const { useCase, requests } = setUp({
      orderType: 'adha',
      adhaSlotId: 'slot-1',
      carcasses: 2,
    });

    await useCase.execute('job-1');

    expect(requests).toEqual([
      {
        vendorId: 'vendor-1',
        method: 'delivery',
        orderTypes: ['adha'],
        adha: {
          carcasses: 2,
          lines: [{ lineId: 'item-1', cuttingStyleId: null, cooked: true }],
          rescheduling: true,
        },
      },
    ]);
  });

  it('keeps every day once the meat is at the kitchen', async () => {
    const { useCase, jobs } = setUp();
    jobs.seed({
      id: 'job-2',
      orderId: 'order-1',
      status: 'cooking',
      kitchen: k1,
    });

    const days = await useCase.execute('job-2');

    expect(days.filter((d) => d.isAvailable)).toHaveLength(2);
  });

  it('is NOT_FOUND for an unknown job, and refuses a status the move refuses', async () => {
    const { useCase, jobs } = setUp();
    jobs.seed({ id: 'job-3', status: 'ready', kitchen: k1 });

    await expect(useCase.execute('nope')).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
    await expect(useCase.execute('job-3')).rejects.toMatchObject({
      code: ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
      details: { status: 'ready', action: 'reschedule' },
    });
  });
});
