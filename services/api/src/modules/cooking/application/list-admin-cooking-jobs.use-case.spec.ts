import { buildCookingKit } from './cooking-test-kit.fake';
import { ListAdminCookingJobsUseCase } from './list-admin-cooking-jobs.use-case';

describe('ListAdminCookingJobsUseCase', () => {
  it('pages today’s jobs by due time, filtered by status', async () => {
    const kit = buildCookingKit();
    kit.jobs.seed({ id: 'b', dueAt: new Date('2026-12-24T14:00:00.000Z') });
    kit.jobs.seed({ id: 'a', dueAt: new Date('2026-12-24T13:00:00.000Z') });
    kit.jobs.seed({ id: 'c', status: 'assigned' });
    kit.jobs.seed({ id: 'other-day', dueDate: '2026-12-25' });
    const useCase = new ListAdminCookingJobsUseCase(
      kit.jobs,
      kit.present,
      kit.clock,
    );

    const first = await useCase.execute(
      { status: 'unassigned' },
      { cursor: null, limit: 1 },
    );
    const second = await useCase.execute(
      { status: 'unassigned' },
      { cursor: first.nextCursor, limit: 1 },
    );

    expect(first.items.map((job) => job.id)).toEqual(['a']);
    expect(second.items.map((job) => job.id)).toEqual(['b']);
    expect(second.nextCursor).toBeNull();
  });
});
