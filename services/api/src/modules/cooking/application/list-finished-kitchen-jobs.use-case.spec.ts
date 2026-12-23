import { buildCookingKit } from './cooking-test-kit.fake';
import { ListFinishedKitchenJobsUseCase } from './list-finished-kitchen-jobs.use-case';

const k1 = { id: 'k1', name: { ar: 'م', en: 'K' } };
const stamps = (at: string | null) => ({
  assignedAt: null,
  meatPreparingAt: null,
  meatSentAt: null,
  meatReceivedAt: null,
  cookingAt: null,
  readyAt: null,
  pickedUpAt: at === null ? null : new Date(at),
  deliveredAt: null,
  cancelledAt: null,
});

describe('ListFinishedKitchenJobsUseCase', () => {
  it('pages the kitchen’s picked-up jobs of the last 30 Riyadh days, newest first', async () => {
    const kit = buildCookingKit();
    kit.jobs.seed({
      id: 'old',
      status: 'picked_up',
      kitchen: k1,
      timestamps: stamps('2026-11-20T10:00:00.000Z'),
    });
    kit.jobs.seed({
      id: 'a',
      status: 'picked_up',
      kitchen: k1,
      timestamps: stamps('2026-12-20T10:00:00.000Z'),
    });
    kit.jobs.seed({
      id: 'b',
      status: 'picked_up',
      kitchen: k1,
      timestamps: stamps('2026-12-23T10:00:00.000Z'),
    });
    kit.jobs.seed({ id: 'open', status: 'cooking', kitchen: k1 });
    const useCase = new ListFinishedKitchenJobsUseCase(
      kit.jobs,
      kit.present,
      kit.clock,
    );

    const first = await useCase.execute('k1', { cursor: null, limit: 1 });
    const second = await useCase.execute('k1', {
      cursor: first.nextCursor,
      limit: 5,
    });

    expect(first.items.map((job) => job.id)).toEqual(['b']);
    expect(second.items.map((job) => job.id)).toEqual(['a']);
    expect(second.nextCursor).toBeNull();
  });
});
