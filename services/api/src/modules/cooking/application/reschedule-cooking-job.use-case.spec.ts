import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Order } from '@modules/orders';
import { buildCookingKit } from './cooking-test-kit.fake';
import { cookingTestOrder } from './cooking-test-order.fake';
import { RescheduleCookingJobUseCase } from './reschedule-cooking-job.use-case';

const k1 = { id: 'k1', name: { ar: 'م', en: 'K' } };

function setUp(
  options: {
    kitchenDay?: boolean;
    orderDay?: ErrorCode;
    order?: Partial<Order>;
  } = {},
) {
  const kit = buildCookingKit();
  kit.kitchens.add({ id: 'k1', dailyCapacity: 3 });
  kit.kitchens.loads.set('k1|2026-12-24', 2);
  kit.jobs.seed({
    id: 'job-1',
    orderId: 'order-1',
    status: 'assigned',
    kitchen: k1,
    items: [kit.item()],
  });
  const steps: string[] = [];
  const useCase = new RescheduleCookingJobUseCase(
    kit.transactions,
    kit.jobs,
    kit.kitchens,
    {
      execute: (id: string) => {
        steps.push(`lock ${id}`);
        return Promise.resolve(cookingTestOrder(options.order));
      },
    },
    {
      execute: (
        order: Order,
        date: string,
        slotId: string | null,
        request: unknown,
      ) => {
        steps.push(
          `move ${order.id} to ${date}${slotId === null ? '' : ` ${slotId}`} ${JSON.stringify(request)}`,
        );
        if (options.orderDay !== undefined) {
          return Promise.reject(new AppError(options.orderDay));
        }
        return Promise.resolve(
          cookingTestOrder({
            fulfilmentDate: date,
            window: { start: '12:00', end: '14:00' },
          }),
        );
      },
    },
    {
      daysWithKitchen: ({ dates }) =>
        Promise.resolve(new Set(options.kitchenDay === false ? [] : dates)),
    },
    kit.present,
    kit.audit,
    kit.realtime,
  );
  return { ...kit, steps, useCase };
}

describe('RescheduleCookingJobUseCase', () => {
  it('moves the order’s day, the job’s due time and its load, audited, under both locks', async () => {
    const { useCase, jobs, kitchens, audit, steps, emitted } = setUp();

    const view = await useCase.execute('job-1', '2026-12-26', 'admin-1');

    expect(view).toMatchObject({
      status: 'assigned',
      kitchen: { id: 'k1' },
      // 12:00 Riyadh, the new day's window.
      dueAt: new Date('2026-12-26T09:00:00.000Z'),
    });
    expect(steps).toEqual([
      'lock order-1',
      'move order-1 to 2026-12-26 {"vendorId":"vendor-1","method":"delivery","orderTypes":["cooked"]}',
    ]);
    expect(jobs.locked).toEqual(['job-1']);
    expect(jobs.jobs.get('job-1')?.dueDate).toBe('2026-12-26');
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(0);
    expect(kitchens.bookedOf('k1', '2026-12-26')).toBe(2);
    expect(audit.rows).toEqual([
      expect.objectContaining({
        action: 'kitchens.job.rescheduled',
        actorId: 'admin-1',
        metadata: {
          orderId: 'order-1',
          fromDate: '2026-12-24',
          toDate: '2026-12-26',
        },
      }),
    ]);
    expect(emitted).toEqual([
      {
        room: 'kitchen:k1',
        event: 'kitchen.job.updated',
        payload: { jobId: 'job-1' },
      },
    ]);
  });

  it('sends the job back to unassigned when its kitchen is full on the new day', async () => {
    const { useCase, kitchens } = setUp();
    kitchens.loads.set('k1|2026-12-26', 2);

    const view = await useCase.execute('job-1', '2026-12-26', 'admin-1');

    expect(view).toMatchObject({
      status: 'unassigned',
      kitchen: null,
      assignedBy: null,
    });
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(0);
    expect(kitchens.bookedOf('k1', '2026-12-26')).toBe(2);
  });

  it('keeps a job whose meat was sent at its kitchen, over capacity, without the kitchen check', async () => {
    const { useCase, jobs, kitchens } = setUp({ kitchenDay: false });
    jobs.seed({
      id: 'job-2',
      orderId: 'order-1',
      status: 'meat_sent',
      kitchen: k1,
      quantity: 2,
    });
    kitchens.loads.set('k1|2026-12-24', 4);
    kitchens.loads.set('k1|2026-12-26', 3);

    const view = await useCase.execute('job-2', '2026-12-26', 'admin-1');

    expect(view).toMatchObject({ status: 'meat_sent', kitchen: { id: 'k1' } });
    expect(kitchens.bookedOf('k1', '2026-12-26')).toBe(5);
  });

  it('moves an unassigned job without any load', async () => {
    const { useCase, jobs, kitchens } = setUp();
    jobs.seed({ id: 'job-3', orderId: 'order-1' });

    const view = await useCase.execute('job-3', '2026-12-26', 'admin-1');

    expect(view.status).toBe('unassigned');
    expect(kitchens.bookedOf('k1', '2026-12-26')).toBe(0);
  });

  it('is DAY_FULL when no kitchen fits the new day, before the order moves', async () => {
    const { useCase, steps } = setUp({ kitchenDay: false });
    await expect(
      useCase.execute('job-1', '2026-12-26', 'a'),
    ).rejects.toMatchObject({ code: ErrorCode.DAY_FULL });
    expect(steps).toEqual(['lock order-1']);
  });

  it('passes on the order day’s refusal (DAY_NOT_AVAILABLE, DAY_FULL)', async () => {
    for (const code of [ErrorCode.DAY_NOT_AVAILABLE, ErrorCode.DAY_FULL]) {
      const { useCase, audit } = setUp({ orderDay: code });
      await expect(
        useCase.execute('job-1', '2026-12-26', 'a'),
      ).rejects.toMatchObject({ code });
      expect(audit.rows).toEqual([]);
    }
  });

  it('is DAY_NOT_AVAILABLE for the order’s own day', async () => {
    const { useCase } = setUp();
    await expect(
      useCase.execute('job-1', '2026-12-24', 'a'),
    ).rejects.toMatchObject({
      code: ErrorCode.DAY_NOT_AVAILABLE,
    });
  });

  it('refuses a job that is ready, picked up or cancelled', async () => {
    const { useCase, jobs } = setUp();
    for (const status of ['ready', 'picked_up', 'cancelled'] as const) {
      jobs.seed({ id: status, orderId: 'order-1', status, kitchen: k1 });
      await expect(
        useCase.execute(status, '2026-12-26', 'a'),
      ).rejects.toMatchObject({
        code: ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
        details: { status, action: 'reschedule' },
      });
    }
  });

  const adhaOrder = {
    orderType: 'adha',
    adhaSlotId: 'slot-1',
    carcasses: 2,
  } as const;

  it('moves an Adha order to its new slot with the season’s request', async () => {
    const { useCase, steps, jobs } = setUp({ order: adhaOrder });

    await useCase.execute('job-1', '2026-12-26', 'admin-1', 'slot-2');

    expect(steps[1]).toBe(
      'move order-1 to 2026-12-26 slot-2 {"vendorId":"vendor-1","method":"delivery","orderTypes":["adha"],"adha":{"carcasses":2,"lines":[],"rescheduling":true}}',
    );
    expect(jobs.jobs.get('job-1')?.dueDate).toBe('2026-12-26');
  });

  it('keeps an Adha order’s own day in another slot', async () => {
    const { useCase, steps } = setUp({ order: adhaOrder });

    await useCase.execute('job-1', '2026-12-24', 'admin-1', 'slot-2');

    expect(steps[1]).toMatch(/^move order-1 to 2026-12-24 slot-2 /);
  });

  it('is ADHA_SLOT_REQUIRED before any write: missing for an Adha order, notAdhaCart for another', async () => {
    for (const [order, slotId, reason] of [
      [adhaOrder, null, 'missing'],
      [{}, 'slot-2', 'notAdhaCart'],
    ] as const) {
      const { useCase, steps, kitchens, audit } = setUp({ order });
      await expect(
        useCase.execute('job-1', '2026-12-26', 'a', slotId),
      ).rejects.toMatchObject({
        code: ErrorCode.ADHA_SLOT_REQUIRED,
        details: { reason },
      });
      expect(steps).toEqual(['lock order-1']);
      expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(2);
      expect(audit.rows).toEqual([]);
    }
  });

  it('is NOT_FOUND for an unknown job', async () => {
    const { useCase } = setUp();
    await expect(
      useCase.execute('nope', '2026-12-26', 'a'),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
  });
});
