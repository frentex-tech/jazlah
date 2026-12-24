import { ErrorCode } from '@common/errors/error-code.enum';
import { AdvanceKitchenJobUseCase } from './advance-kitchen-job.use-case';
import { buildCookingKit } from './cooking-test-kit.fake';

const k1 = { id: 'k1', name: { ar: 'م', en: 'K' } };

function setUp() {
  const kit = buildCookingKit();
  kit.jobs.seed({ id: 'sent', status: 'meat_sent', kitchen: k1 });
  kit.jobs.seed({ id: 'received', status: 'received', kitchen: k1 });
  const useCase = new AdvanceKitchenJobUseCase(
    kit.transactions,
    kit.jobs,
    kit.present,
    kit.clock,
  );
  return { ...kit, useCase };
}

describe('AdvanceKitchenJobUseCase', () => {
  it('records the meat received, under the job lock', async () => {
    const { useCase, jobs, clock } = setUp();
    const view = await useCase.execute('k1', 'sent', 'received');
    expect(view.status).toBe('received');
    expect(view.timestamps.meatReceivedAt).toEqual(clock.now());
    expect(jobs.locked).toEqual(['sent']);
  });

  it('starts cooking a received job', async () => {
    const { useCase, clock } = setUp();
    const view = await useCase.execute('k1', 'received', 'cooking');
    expect(view.status).toBe('cooking');
    expect(view.timestamps.cookingAt).toEqual(clock.now());
  });

  it('receives and starts at the same instant', async () => {
    const { useCase, clock } = setUp();
    const view = await useCase.execute('k1', 'sent', 'start');
    expect(view).toMatchObject({ status: 'cooking', boardColumn: 'cooking' });
    expect(view.timestamps.meatReceivedAt).toEqual(clock.now());
    expect(view.timestamps.cookingAt).toEqual(clock.now());
  });

  it('answers a replayed step with the job unchanged', async () => {
    const { useCase, clock } = setUp();
    await useCase.execute('k1', 'sent', 'received');
    clock.set(new Date('2026-12-24T06:00:00.000Z'));
    const view = await useCase.execute('k1', 'sent', 'received');
    expect(view.timestamps.meatReceivedAt).toEqual(
      new Date('2026-12-24T05:00:00.000Z'),
    );
  });

  it('is NOT_FOUND for another kitchen’s job', async () => {
    const { useCase } = setUp();
    await expect(
      useCase.execute('k2', 'sent', 'received'),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
  });

  it('refuses a step out of order', async () => {
    const { useCase } = setUp();
    await expect(
      useCase.execute('k1', 'received', 'start'),
    ).rejects.toMatchObject({
      code: ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
      details: { status: 'received', action: 'start' },
    });
  });
});
