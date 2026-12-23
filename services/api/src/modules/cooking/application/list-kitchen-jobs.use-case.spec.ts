import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCookingKit } from './cooking-test-kit.fake';
import { ListKitchenJobsUseCase } from './list-kitchen-jobs.use-case';

const k1 = { id: 'k1', name: { ar: 'م', en: 'K' } };

describe('ListKitchenJobsUseCase', () => {
  function setUp() {
    const kit = buildCookingKit();
    kit.jobs.seed({ id: 'new', status: 'assigned', kitchen: k1 });
    kit.jobs.seed({ id: 'cooking', status: 'cooking', kitchen: k1 });
    kit.jobs.seed({ id: 'cancelled', status: 'cancelled', kitchen: k1 });
    kit.jobs.seed({
      id: 'tomorrow',
      status: 'assigned',
      kitchen: k1,
      dueDate: '2026-12-25',
    });
    kit.jobs.seed({
      id: 'other',
      status: 'assigned',
      kitchen: { ...k1, id: 'k2' },
    });
    return new ListKitchenJobsUseCase(kit.jobs, kit.present, kit.clock);
  }

  it('answers today’s own jobs, cancelled left out, with the column counts', async () => {
    const board = await setUp().execute('k1', {});
    expect(board.items.map((job) => job.id).sort()).toEqual(['cooking', 'new']);
    expect(board.counts).toEqual({
      new: 1,
      cooking: 1,
      ready: 0,
      handedOver: 0,
    });
  });

  it('reads a range of days', async () => {
    const board = await setUp().execute('k1', {
      from: '2026-12-24',
      to: '2026-12-25',
    });
    expect(board.items).toHaveLength(3);
  });

  it('refuses a range backwards or over 7 days', async () => {
    const useCase = setUp();
    await expect(
      useCase.execute('k1', { from: '2026-12-24', to: '2026-12-23' }),
    ).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      details: [{ field: 'to', constraints: ['minRange'] }],
    });
    await expect(
      useCase.execute('k1', { from: '2026-12-24', to: '2026-12-31' }),
    ).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      details: [{ field: 'to', constraints: ['maxRange'] }],
    });
  });
});
