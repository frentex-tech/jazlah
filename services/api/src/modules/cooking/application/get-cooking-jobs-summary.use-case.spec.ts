import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCookingKit } from './cooking-test-kit.fake';
import { GetCookingJobsSummaryUseCase } from './get-cooking-jobs-summary.use-case';
import { ListJobsWithoutKitchenUseCase } from './list-jobs-without-kitchen.use-case';

function setUp() {
  const kit = buildCookingKit();
  kit.jobs.seed({ id: 'u', items: [kit.item()] });
  kit.jobs.seed({ id: 'p', status: 'meat_preparing' });
  kit.jobs.seed({ id: 'r', status: 'received' });
  kit.jobs.seed({ id: 'x', status: 'ready' });
  kit.jobs.seed({ id: 'tomorrow', dueDate: '2026-12-25' });
  return new GetCookingJobsSummaryUseCase(
    kit.jobs,
    new ListJobsWithoutKitchenUseCase(kit.jobs, kit.kitchens, kit.coverage),
    kit.present,
    kit.clock,
  );
}

describe('GetCookingJobsSummaryUseCase', () => {
  it('answers the week’s day strip, today’s KPIs and the no-kitchen banner', async () => {
    const summary = await setUp().execute({});

    expect(summary.days).toHaveLength(7);
    expect(summary.days.slice(0, 2)).toEqual([
      { date: '2026-12-24', count: 4 },
      { date: '2026-12-25', count: 1 },
    ]);
    expect(summary.kpis).toEqual({
      unassigned: 1,
      meatPreparing: 1,
      atKitchen: 1,
      readyForPickup: 1,
    });
    expect(summary.noKitchen).toEqual({
      count: 1,
      assignBy: new Date('2026-12-24T11:00:00.000Z'),
    });
  });

  it('refuses a strip over 31 days or backwards', async () => {
    await expect(
      setUp().execute({ from: '2026-12-01', to: '2027-01-01' }),
    ).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      details: [{ field: 'to', constraints: ['maxRange'] }],
    });
    await expect(
      setUp().execute({ from: '2026-12-02', to: '2026-12-01' }),
    ).rejects.toMatchObject({
      details: [{ field: 'to', constraints: ['minRange'] }],
    });
  });
});
