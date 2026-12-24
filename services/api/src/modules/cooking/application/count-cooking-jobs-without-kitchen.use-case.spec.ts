import { buildCookingKit } from './cooking-test-kit.fake';
import { CountCookingJobsWithoutKitchenUseCase } from './count-cooking-jobs-without-kitchen.use-case';
import { ListJobsWithoutKitchenUseCase } from './list-jobs-without-kitchen.use-case';

function setUp(enabled: boolean) {
  const kit = buildCookingKit();
  kit.jobs.seed({ id: 'today', items: [kit.item()] });
  kit.jobs.seed({ id: 'tomorrow', dueDate: '2026-12-25', items: [kit.item()] });
  kit.jobs.seed({ id: 'later', dueDate: '2026-12-26', items: [kit.item()] });
  return new CountCookingJobsWithoutKitchenUseCase(
    { isEnabled: () => Promise.resolve(enabled) },
    new ListJobsWithoutKitchenUseCase(kit.jobs, kit.kitchens, kit.coverage),
    kit.clock,
  );
}

describe('CountCookingJobsWithoutKitchenUseCase', () => {
  it('counts today’s and tomorrow’s jobs no kitchen can take', async () => {
    expect(await setUp(true).execute()).toBe(2);
  });

  it('is 0 while the kitchens flag is off', async () => {
    expect(await setUp(false).execute()).toBe(0);
  });
});
