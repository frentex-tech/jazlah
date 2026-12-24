import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryCookingJobs } from '../domain/fakes/in-memory-cooking-jobs.fake';
import { AssignCookingJobUseCase } from './assign-cooking-job.use-case';
import { buildCookingKit } from './cooking-test-kit.fake';

function setUp() {
  const kit = buildCookingKit();
  kit.kitchens.add({ id: 'k1' });
  kit.kitchens.add({ id: 'k2' });
  const job = kit.jobs.seed({ id: 'job-1', items: [kit.item()] });
  const useCase = new AssignCookingJobUseCase(
    kit.transactions,
    kit.jobs,
    kit.kitchens,
    kit.coverage,
    kit.present,
    kit.audit,
    kit.realtime,
    kit.clock,
  );
  return { ...kit, job, useCase };
}

describe('AssignCookingJobUseCase', () => {
  it('assigns an unassigned job under its lock, books the day, audits it and tells the kitchen', async () => {
    const { useCase, jobs, kitchens, audit, emitted, clock } = setUp();

    const view = await useCase.execute('job-1', 'k1', 'admin-1');

    expect(view).toMatchObject({
      status: 'assigned',
      assignedBy: 'admin',
      kitchen: { id: 'k1' },
    });
    expect(view.timestamps.assignedAt).toEqual(clock.now());
    expect(jobs.locked).toEqual(['job-1']);
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(2);
    expect(audit.rows).toEqual([
      expect.objectContaining({
        actorId: 'admin-1',
        action: 'kitchens.job.assigned',
        entity: 'cooking_job',
        entityId: 'job-1',
      }),
    ]);
    expect(emitted).toEqual([
      {
        room: 'kitchen:k1',
        event: 'kitchen.job.assigned',
        payload: { jobId: 'job-1' },
      },
    ]);
  });

  it('starts the meat at once when the order is already preparing', async () => {
    const { useCase, jobs, clock } = setUp();
    jobs.seed({
      id: 'job-2',
      order: InMemoryCookingJobs.order({ status: 'preparing' }),
    });

    const view = await useCase.execute('job-2', 'k1', 'admin-1');

    expect(view.status).toBe('meat_preparing');
    expect(view.timestamps.meatPreparingAt).toEqual(clock.now());
  });

  it('moves a job to another kitchen, the day load with it, audited as a reassignment', async () => {
    const { useCase, kitchens, audit, emitted } = setUp();
    await useCase.execute('job-1', 'k1', 'admin-1');

    const view = await useCase.execute('job-1', 'k2', 'admin-1');

    expect(view.kitchen?.id).toBe('k2');
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(0);
    expect(kitchens.bookedOf('k2', '2026-12-24')).toBe(2);
    expect(audit.rows.at(-1)).toMatchObject({
      action: 'kitchens.job.reassigned',
      metadata: expect.objectContaining({ fromKitchenId: 'k1' }) as object,
    });
    expect(emitted.at(-1)).toEqual({
      room: 'kitchen:k1',
      event: 'kitchen.job.updated',
      payload: { jobId: 'job-1' },
    });
  });

  it('writes the two day loads of a reassign in ascending kitchenId order', async () => {
    for (const [from, to, expected] of [
      ['k1', 'k2', ['free k1', 'book k2']],
      ['k2', 'k1', ['book k1', 'free k2']],
    ] as const) {
      const { useCase, kitchens } = setUp();
      await useCase.execute('job-1', from, 'admin-1');
      const writes: string[] = [];
      const book = kitchens.book.bind(kitchens);
      const free = kitchens.free.bind(kitchens);
      jest.spyOn(kitchens, 'book').mockImplementation((id, date, quantity) => {
        writes.push(`book ${id}`);
        return book(id, date, quantity);
      });
      jest.spyOn(kitchens, 'free').mockImplementation((id, date, quantity) => {
        writes.push(`free ${id}`);
        return free(id, date, quantity);
      });

      await useCase.execute('job-1', to, 'admin-1');

      expect(writes).toEqual(expected);
      expect(kitchens.bookedOf(from, '2026-12-24')).toBe(0);
      expect(kitchens.bookedOf(to, '2026-12-24')).toBe(2);
    }
  });

  it('frees nothing when the lower-id new kitchen is full', async () => {
    const { useCase, kitchens } = setUp();
    kitchens.add({ id: 'k0', dailyCapacity: 3 });
    kitchens.loads.set('k0|2026-12-24', 2);
    await useCase.execute('job-1', 'k1', 'admin-1');

    await expect(useCase.execute('job-1', 'k0', 'a')).rejects.toMatchObject({
      code: ErrorCode.KITCHEN_FULL,
    });
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(2);
  });

  it('answers the job unchanged for its own kitchen again', async () => {
    const { useCase, kitchens, audit } = setUp();
    await useCase.execute('job-1', 'k1', 'admin-1');

    await useCase.execute('job-1', 'k1', 'admin-1');

    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(2);
    expect(audit.rows).toHaveLength(1);
  });

  it('is NOT_FOUND for an unknown job or kitchen', async () => {
    const { useCase } = setUp();
    await expect(useCase.execute('nope', 'k1', 'a')).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
    await expect(useCase.execute('job-1', 'nope', 'a')).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });

  it('refuses a job past meat_preparing', async () => {
    const { useCase, jobs } = setUp();
    jobs.seed({ id: 'job-3', status: 'meat_sent' });
    await expect(useCase.execute('job-3', 'k1', 'a')).rejects.toMatchObject({
      code: ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
      details: { status: 'meat_sent', action: 'assign' },
    });
  });

  it('refuses a paused kitchen, another zone, a dish it does not cook and a full day', async () => {
    const { useCase, kitchens } = setUp();
    kitchens.add({ id: 'paused', status: 'paused' });
    kitchens.add({ id: 'zone', zoneIds: ['zone-9'] });
    kitchens.add({ id: 'dish', dishIds: ['dish-9'] });
    kitchens.add({ id: 'full', dailyCapacity: 3 });
    kitchens.loads.set('full|2026-12-24', 2);

    await expect(useCase.execute('job-1', 'paused', 'a')).rejects.toMatchObject(
      { code: ErrorCode.KITCHEN_PAUSED },
    );
    await expect(useCase.execute('job-1', 'zone', 'a')).rejects.toMatchObject({
      code: ErrorCode.KITCHEN_ZONE_NOT_SERVED,
    });
    await expect(useCase.execute('job-1', 'dish', 'a')).rejects.toMatchObject({
      code: ErrorCode.KITCHEN_DISH_NOT_COOKED,
      details: { dishIds: ['dish-1'] },
    });
    await expect(useCase.execute('job-1', 'full', 'a')).rejects.toMatchObject({
      code: ErrorCode.KITCHEN_FULL,
      details: { date: '2026-12-24', remaining: 1 },
    });
  });

  it('reports the room left after the failed booking, not before it (a parallel booking took it)', async () => {
    const { useCase, kitchens } = setUp();
    kitchens.add({ id: 'race', dailyCapacity: 3 });
    kitchens.loads.set('race|2026-12-24', 2);
    const book = kitchens.book.bind(kitchens);
    // A parallel assign books the last place between this one's read and its booking.
    kitchens.book = (kitchenId, date, quantity) => {
      kitchens.loads.set('race|2026-12-24', 3);
      return book(kitchenId, date, quantity);
    };

    await expect(useCase.execute('job-1', 'race', 'a')).rejects.toMatchObject({
      code: ErrorCode.KITCHEN_FULL,
      details: { date: '2026-12-24', remaining: 0 },
    });
  });
});
