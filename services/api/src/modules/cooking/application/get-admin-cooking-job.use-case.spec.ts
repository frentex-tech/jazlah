import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCookingKit } from './cooking-test-kit.fake';
import { GetAdminCookingJobUseCase } from './get-admin-cooking-job.use-case';

describe('GetAdminCookingJobUseCase', () => {
  it('answers the job with its zone, servings and assign-by time', async () => {
    const kit = buildCookingKit();
    kit.jobs.seed({ id: 'job-1', items: [kit.item()] });

    const view = await new GetAdminCookingJobUseCase(
      kit.jobs,
      kit.present,
    ).execute('job-1');

    expect(view).toMatchObject({
      id: 'job-1',
      servings: 8,
      zone: { id: 'zone-1' },
      assignBy: new Date('2026-12-24T11:00:00.000Z'),
      lateMinutes: null,
    });
  });

  it('is NOT_FOUND for an unknown job', async () => {
    const kit = buildCookingKit();
    await expect(
      new GetAdminCookingJobUseCase(kit.jobs, kit.present).execute('nope'),
    ).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
