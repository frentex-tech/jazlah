import { buildCookingKit } from './cooking-test-kit.fake';
import { ReadOrderCookingJobUseCase } from './read-order-cooking-job.use-case';

function setUp(enabled = true) {
  const kit = buildCookingKit();
  kit.jobs.seed({
    id: 'job-1',
    orderId: 'order-1',
    status: 'cooking',
    kitchen: { id: 'k1', name: { ar: 'مطبخ', en: 'K' } },
  });
  return new ReadOrderCookingJobUseCase(
    kit.jobs,
    { isEnabled: () => Promise.resolve(enabled) },
    kit.present,
  );
}

describe('ReadOrderCookingJobUseCase', () => {
  it('answers the customer the stages only', async () => {
    const job = await setUp().jobOf('order-1', 'customer');
    expect(job).toMatchObject({
      stage: 'cooking',
      kitchenName: { ar: 'مطبخ', en: 'K' },
      job: null,
    });
    expect(job?.stages.map((stage) => stage.stage)).toEqual([
      'preparing',
      'at_kitchen',
      'cooking',
      'ready',
      'on_the_way',
    ]);
  });

  it('answers staff the whole job', async () => {
    expect((await setUp().jobOf('order-1', 'staff'))?.job).toMatchObject({
      id: 'job-1',
    });
  });

  it('is null without a job or with the flag off', async () => {
    expect(await setUp().jobOf('order-2', 'staff')).toBeNull();
    expect(await setUp(false).jobOf('order-1', 'staff')).toBeNull();
  });
});
