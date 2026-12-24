import { buildCookingKit } from './cooking-test-kit.fake';
import { ListJobsWithoutKitchenUseCase } from './list-jobs-without-kitchen.use-case';

describe('ListJobsWithoutKitchenUseCase', () => {
  it('answers the unassigned jobs no kitchen can take on their day', async () => {
    const kit = buildCookingKit();
    kit.kitchens.add({ id: 'k1', dishIds: ['dish-1'] });
    kit.jobs.seed({ id: 'fits', items: [kit.item()] });
    kit.jobs.seed({ id: 'blocked', items: [kit.item({ dishId: 'dish-9' })] });
    kit.jobs.seed({
      id: 'assigned',
      status: 'assigned',
      items: [kit.item({ dishId: 'dish-9' })],
    });

    const jobs = await new ListJobsWithoutKitchenUseCase(
      kit.jobs,
      kit.kitchens,
      kit.coverage,
    ).execute(['2026-12-24']);

    expect(jobs.map((job) => job.id)).toEqual(['blocked']);
  });
});
