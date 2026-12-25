import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Order } from '@modules/orders';
import type { CheckoutDay } from '@modules/scheduling';
import { AssignBestKitchenUseCase } from './assign-best-kitchen.use-case';
import { buildCookingKit } from './cooking-test-kit.fake';
import { cookingTestOrder } from './cooking-test-order.fake';
import { FindKitchenDaysUseCase } from './find-kitchen-days.use-case';
import { ListCookingJobRescheduleDaysUseCase } from './list-cooking-job-reschedule-days.use-case';
import { RescheduleCookingJobUseCase } from './reschedule-cooking-job.use-case';

const k1 = { id: 'k1', name: { ar: 'م', en: 'K' } };

function setUp(
  options: {
    /** Overrides the real day check (a race: the room taken after it). */
    kitchenDays?: Pick<FindKitchenDaysUseCase, 'daysWithKitchen'>;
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
  const kitchenDays = new FindKitchenDaysUseCase(kit.kitchens, kit.coverage, {
    isEnabled: () => Promise.resolve(true),
  });
  const useCase = new RescheduleCookingJobUseCase(
    kit.transactions,
    kit.jobs,
    kit.kitchens,
    new AssignBestKitchenUseCase(kit.kitchens),
    kit.coverage,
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
    options.kitchenDays ?? kitchenDays,
    kit.present,
    kit.audit,
    kit.realtime,
    kit.clock,
  );
  return { ...kit, steps, kitchenDays, useCase };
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

  it('moves the job to the nearest other fitting kitchen when its own is full on the new day', async () => {
    const { useCase, jobs, kitchens, audit, emitted } = setUp();
    kitchens.add({ id: 'k2', latitude: 24.8 });
    kitchens.add({ id: 'k3', latitude: 24.9 });
    kitchens.loads.set('k1|2026-12-26', 2);

    const view = await useCase.execute('job-1', '2026-12-26', 'admin-1');

    expect(view).toMatchObject({
      status: 'assigned',
      kitchen: { id: 'k2' },
      assignedBy: 'auto',
    });
    expect(jobs.jobs.get('job-1')?.timestamps.assignedAt).toEqual(
      new Date('2026-12-24T05:00:00.000Z'),
    );
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(0);
    expect(kitchens.bookedOf('k1', '2026-12-26')).toBe(2);
    expect(kitchens.bookedOf('k2', '2026-12-26')).toBe(2);
    expect(kitchens.bookedOf('k3', '2026-12-26')).toBe(0);
    expect(audit.rows.map((row) => [row.action, row.metadata])).toEqual([
      // The reschedule first, then the kitchen it moved the job to (QA K-4).
      [
        'kitchens.job.rescheduled',
        { orderId: 'order-1', fromDate: '2026-12-24', toDate: '2026-12-26' },
      ],
      [
        'kitchens.job.reassigned',
        {
          orderId: 'order-1',
          kitchenId: 'k2',
          kitchenName: 'مطبخ k2',
          assignedBy: 'auto',
          fromKitchenId: 'k1',
        },
      ],
    ]);
    expect(emitted.map((e) => [e.room, e.event])).toEqual([
      ['kitchen:k2', 'kitchen.job.assigned'],
      ['kitchen:k1', 'kitchen.job.updated'],
    ]);
  });

  it('keeps its own kitchen when it fits, though another is nearer', async () => {
    const { useCase, kitchens } = setUp();
    kitchens.add({ id: 'k0' });
    kitchens.add({ id: 'k1', dailyCapacity: 3, latitude: 24.9 });

    const view = await useCase.execute('job-1', '2026-12-26', 'admin-1');

    expect(view.kitchen?.id).toBe('k1');
    expect(kitchens.bookedOf('k0', '2026-12-26')).toBe(0);
  });

  it('keeps a meat_preparing job’s status at its new kitchen', async () => {
    const { useCase, jobs, kitchens, item } = setUp();
    kitchens.add({ id: 'k2' });
    kitchens.loads.set('k1|2026-12-26', 3);
    jobs.seed({
      id: 'job-4',
      orderId: 'order-1',
      status: 'meat_preparing',
      kitchen: k1,
      items: [item()],
    });
    kitchens.loads.set('k1|2026-12-24', 4);

    const view = await useCase.execute('job-4', '2026-12-26', 'admin-1');

    expect(view).toMatchObject({
      status: 'meat_preparing',
      kitchen: { id: 'k2' },
    });
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(2);
    expect(kitchens.bookedOf('k2', '2026-12-26')).toBe(2);
  });

  it('gives an unassigned job a kitchen on its new day', async () => {
    const { useCase, jobs, kitchens, audit, emitted, item } = setUp();
    jobs.seed({ id: 'job-3', orderId: 'order-1', items: [item()] });

    const view = await useCase.execute('job-3', '2026-12-26', 'admin-1');

    expect(view).toMatchObject({
      status: 'assigned',
      kitchen: { id: 'k1' },
      assignedBy: 'auto',
    });
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(2);
    expect(kitchens.bookedOf('k1', '2026-12-26')).toBe(2);
    expect(audit.rows.map((row) => row.action)).toEqual([
      'kitchens.job.rescheduled',
      'kitchens.job.assigned',
    ]);
    expect(emitted).toEqual([
      {
        room: 'kitchen:k1',
        event: 'kitchen.job.assigned',
        payload: { jobId: 'job-3' },
      },
    ]);
  });

  it('is DAY_FULL, writing nothing, when the room is taken after the day check', async () => {
    const { useCase, jobs, kitchens, audit, emitted } = setUp({
      kitchenDays: {
        daysWithKitchen: ({ dates }) => Promise.resolve(new Set(dates)),
      },
    });
    kitchens.loads.set('k1|2026-12-23', 3);

    // An earlier day books before it frees, so even this fake (no rollback) keeps every load.
    await expect(
      useCase.execute('job-1', '2026-12-23', 'admin-1'),
    ).rejects.toMatchObject({ code: ErrorCode.DAY_FULL });
    expect(jobs.jobs.get('job-1')).toMatchObject({
      status: 'assigned',
      kitchen: k1,
      dueDate: '2026-12-24',
    });
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(2);
    expect(kitchens.bookedOf('k1', '2026-12-23')).toBe(3);
    expect(audit.rows).toEqual([]);
    expect(emitted).toEqual([]);
  });

  it('keeps a job whose meat was sent at its kitchen, over capacity, without the kitchen check', async () => {
    const { useCase, jobs, kitchens } = setUp();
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

  it('is DAY_FULL when no kitchen fits the new day, before the order moves', async () => {
    const { useCase, steps, jobs, kitchens, audit } = setUp();
    kitchens.add({ id: 'k2', zoneIds: [] });
    kitchens.loads.set('k1|2026-12-26', 3);
    await expect(
      useCase.execute('job-1', '2026-12-26', 'a'),
    ).rejects.toMatchObject({ code: ErrorCode.DAY_FULL });
    expect(steps).toEqual(['lock order-1']);
    expect(jobs.jobs.get('job-1')?.dueDate).toBe('2026-12-24');
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(2);
    expect(audit.rows).toEqual([]);
  });

  it('agrees with its days list: an available day passes, a FULL day is DAY_FULL', async () => {
    const { useCase, jobs, kitchens, kitchenDays } = setUp();
    kitchens.loads.set('k1|2026-12-26', 3);
    const day = (date: string): CheckoutDay => ({
      date,
      isAvailable: true,
      reason: null,
      window: null,
      label: null,
      hijriDay: null,
      slots: null,
    });
    const list = new ListCookingJobRescheduleDaysUseCase(
      jobs,
      {
        execute: () => Promise.resolve([day('2026-12-25'), day('2026-12-26')]),
      },
      kitchenDays,
    );

    const days = await list.execute('job-1');

    expect(days.map((d) => [d.date, d.isAvailable, d.reason])).toEqual([
      ['2026-12-25', true, null],
      ['2026-12-26', false, 'FULL'],
    ]);
    await expect(
      useCase.execute('job-1', '2026-12-26', 'a'),
    ).rejects.toMatchObject({ code: ErrorCode.DAY_FULL });
    await expect(
      useCase.execute('job-1', '2026-12-25', 'a'),
    ).resolves.toMatchObject({ kitchen: { id: 'k1' } });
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
      'move order-1 to 2026-12-26 slot-2 {"vendorId":"vendor-1","method":"delivery","orderTypes":["adha"],"adha":{"carcasses":2,"lines":[{"lineId":"item-1","cuttingStyleId":null,"cooked":true}],"rescheduling":true}}',
    );
    expect(jobs.jobs.get('job-1')?.dueDate).toBe('2026-12-26');
  });

  it('keeps an Adha order’s own day in another slot, its kitchen and load unchanged', async () => {
    const { useCase, steps, kitchens, audit } = setUp({ order: adhaOrder });
    // Its kitchen is full with the job's own load: the same day needs no room again.
    kitchens.add({ id: 'k1', dailyCapacity: 2 });

    const view = await useCase.execute(
      'job-1',
      '2026-12-24',
      'admin-1',
      'slot-2',
    );

    expect(steps[1]).toMatch(/^move order-1 to 2026-12-24 slot-2 /);
    expect(view.kitchen?.id).toBe('k1');
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(2);
    expect(audit.rows.map((row) => row.action)).toEqual([
      'kitchens.job.rescheduled',
    ]);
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
