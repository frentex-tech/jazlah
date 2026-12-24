import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCookingKit } from './cooking-test-kit.fake';
import { MarkCookingJobMeatSentUseCase } from './mark-cooking-job-meat-sent.use-case';

function setUp() {
  const kit = buildCookingKit();
  kit.jobs.seed({
    id: 'job-1',
    status: 'meat_preparing',
    kitchen: { id: 'k1', name: { ar: 'م', en: 'K' } },
  });
  const useCase = new MarkCookingJobMeatSentUseCase(
    kit.transactions,
    kit.jobs,
    kit.present,
    kit.audit,
    kit.realtime,
    kit.clock,
  );
  return { ...kit, useCase };
}

const courier = { name: 'فهد', phone: '+966500000009' };

describe('MarkCookingJobMeatSentUseCase', () => {
  it('records the driver and the time, audited, and tells the kitchen', async () => {
    const { useCase, jobs, audit, emitted, clock } = setUp();

    const view = await useCase.execute('job-1', courier, 'admin-1');

    expect(view).toMatchObject({ status: 'meat_sent', meatCourier: courier });
    expect(view.timestamps.meatSentAt).toEqual(clock.now());
    expect(jobs.locked).toEqual(['job-1']);
    expect(audit.rows).toEqual([
      expect.objectContaining({
        action: 'kitchens.job.meat_sent',
        actorId: 'admin-1',
        entityId: 'job-1',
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

  it('is NOT_FOUND for an unknown job', async () => {
    const { useCase } = setUp();
    await expect(useCase.execute('nope', courier, 'a')).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });

  it('refuses a job not preparing its meat', async () => {
    const { useCase, jobs } = setUp();
    jobs.seed({ id: 'job-2', status: 'assigned' });
    await expect(useCase.execute('job-2', courier, 'a')).rejects.toMatchObject({
      code: ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
      details: { status: 'assigned', action: 'meat-sent' },
    });
  });
});
