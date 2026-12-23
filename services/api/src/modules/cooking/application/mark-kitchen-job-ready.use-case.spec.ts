import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCookingKit } from './cooking-test-kit.fake';
import { MarkKitchenJobReadyUseCase } from './mark-kitchen-job-ready.use-case';

const k1 = { id: 'k1', name: { ar: 'م', en: 'K' } };

function setUp() {
  const kit = buildCookingKit();
  kit.jobs.seed({
    id: 'job-1',
    orderId: 'order-1',
    status: 'cooking',
    kitchen: k1,
  });
  const steps: string[] = [];
  const useCase = new MarkKitchenJobReadyUseCase(
    kit.transactions,
    kit.jobs,
    {
      execute: (orderId: string) => {
        steps.push(`lock ${orderId}`);
        return Promise.resolve(null as never);
      },
    },
    {
      execute: (
        orderId: string,
        to: string,
        actor: { type: string; id: string | null },
      ) => {
        steps.push(`${orderId} → ${to} by ${actor.type} ${actor.id ?? ''}`);
        return Promise.resolve(null as never);
      },
    },
    kit.present,
    kit.clock,
  );
  return { ...kit, steps, useCase };
}

describe('MarkKitchenJobReadyUseCase', () => {
  it('locks the order, then the job, and moves both to ready as the kitchen', async () => {
    const { useCase, jobs, steps, clock } = setUp();

    const view = await useCase.execute('k1', 'user-1', 'job-1');

    expect(view.status).toBe('ready');
    expect(view.timestamps.readyAt).toEqual(clock.now());
    expect(view.lateMinutes).toBe(0);
    expect(jobs.locked).toEqual(['job-1']);
    expect(steps).toEqual([
      'lock order-1',
      'order-1 → ready by kitchen user-1',
    ]);
  });

  it('answers a replay unchanged without moving the order again', async () => {
    const { useCase, steps } = setUp();
    await useCase.execute('k1', 'user-1', 'job-1');
    await useCase.execute('k1', 'user-1', 'job-1');
    expect(steps.filter((step) => step.includes('→'))).toHaveLength(1);
  });

  it('is NOT_FOUND for another kitchen’s job', async () => {
    const { useCase, steps } = setUp();
    await expect(useCase.execute('k2', 'u', 'job-1')).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
    expect(steps).toEqual([]);
  });

  it('refuses a job not cooking', async () => {
    const { useCase, jobs } = setUp();
    jobs.seed({ id: 'job-2', status: 'received', kitchen: k1 });
    await expect(useCase.execute('k1', 'u', 'job-2')).rejects.toMatchObject({
      code: ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
      details: { status: 'received', action: 'ready' },
    });
  });
});
