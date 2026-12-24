import { ErrorCode } from '@common/errors/error-code.enum';
import type { OrderStatus } from '@modules/orders';
import { buildCookingKit } from './cooking-test-kit.fake';
import { cookingTestOrder } from './cooking-test-order.fake';
import { SyncCookingJobUseCase } from './sync-cooking-job.use-case';

const k1 = { id: 'k1', name: { ar: 'م', en: 'K' } };
const at = new Date('2026-12-24T07:00:00.000Z');

function setUp() {
  const kit = buildCookingKit();
  kit.kitchens.add({ id: 'k1' });
  kit.kitchens.loads.set('k1|2026-12-24', 2);
  const created: string[] = [];
  const useCase = new SyncCookingJobUseCase(
    kit.jobs,
    kit.kitchens,
    {
      execute: (order) => {
        created.push(order.id);
        return Promise.resolve(null);
      },
    },
    kit.realtime,
    kit.clock,
  );
  return { ...kit, created, useCase };
}

const moved = (status: OrderStatus) =>
  cookingTestOrder({
    status,
    history: [
      {
        from: null,
        to: status,
        actorType: 'system',
        actorId: null,
        note: null,
        at,
      },
    ],
  });

describe('SyncCookingJobUseCase', () => {
  it('makes the job when the order is confirmed', async () => {
    const { useCase, created } = setUp();
    await useCase.apply(moved('confirmed'), 'system');
    expect(created).toEqual(['order-1']);
  });

  it('starts the meat of an assigned job when the order starts preparing, at its time', async () => {
    const { useCase, jobs } = setUp();
    jobs.seed({
      id: 'job-1',
      orderId: 'order-1',
      status: 'assigned',
      kitchen: k1,
    });

    await useCase.apply(moved('preparing'), 'vendor');

    expect(jobs.jobs.get('job-1')).toMatchObject({ status: 'meat_preparing' });
    expect(jobs.jobs.get('job-1')?.timestamps.meatPreparingAt).toEqual(at);
    expect(jobs.locked).toEqual(['job-1']);
  });

  it('cancels the job with its order, frees its load and tells the kitchen', async () => {
    const { useCase, jobs, kitchens, emitted } = setUp();
    jobs.seed({
      id: 'job-1',
      orderId: 'order-1',
      status: 'cooking',
      kitchen: k1,
    });

    await useCase.apply(moved('cancelled'), 'admin');

    expect(jobs.jobs.get('job-1')?.status).toBe('cancelled');
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(0);
    expect(emitted).toEqual([
      {
        room: 'kitchen:k1',
        event: 'kitchen.job.updated',
        payload: { jobId: 'job-1' },
      },
    ]);
  });

  it('refuses ready from anyone but the kitchen on a cooking order (D-4)', async () => {
    const { useCase, jobs } = setUp();
    jobs.seed({
      id: 'job-1',
      orderId: 'order-1',
      status: 'cooking',
      kitchen: k1,
    });

    await expect(useCase.apply(moved('ready'), 'vendor')).rejects.toMatchObject(
      {
        code: ErrorCode.ORDER_READY_BY_KITCHEN,
      },
    );
    await expect(
      useCase.apply(moved('ready'), 'kitchen'),
    ).resolves.toBeUndefined();
  });

  it('does nothing for an order without a job', async () => {
    const { useCase, emitted } = setUp();
    await useCase.apply(moved('ready'), 'vendor');
    await useCase.apply(moved('cancelled'), 'admin');
    expect(emitted).toEqual([]);
  });
});
