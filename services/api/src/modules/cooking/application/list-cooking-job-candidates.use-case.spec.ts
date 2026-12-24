import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCookingKit } from './cooking-test-kit.fake';
import { ListCookingJobCandidatesUseCase } from './list-cooking-job-candidates.use-case';

describe('ListCookingJobCandidatesUseCase', () => {
  it('lists every kitchen, the available ones first, nearest first, with why', async () => {
    const kit = buildCookingKit();
    kit.kitchens.add({ id: 'near-paused', status: 'paused' });
    kit.kitchens.add({ id: 'far', latitude: 24.8 });
    kit.jobs.seed({ id: 'job-1', items: [kit.item()] });

    const candidates = await new ListCookingJobCandidatesUseCase(
      kit.jobs,
      kit.kitchens,
      kit.coverage,
    ).execute('job-1');

    expect(candidates.map((c) => [c.kitchenId, c.available])).toEqual([
      ['far', true],
      ['near-paused', false],
    ]);
    expect(candidates[0]).toMatchObject({
      remaining: 10,
      servesZone: true,
      cooksDishes: true,
    });
  });

  it('is NOT_FOUND for an unknown job', async () => {
    const kit = buildCookingKit();
    await expect(
      new ListCookingJobCandidatesUseCase(
        kit.jobs,
        kit.kitchens,
        kit.coverage,
      ).execute('nope'),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
  });
});
