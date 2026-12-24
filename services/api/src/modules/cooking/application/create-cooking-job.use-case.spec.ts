import { Money } from '@common/money/money';
import { AssignBestKitchenUseCase } from './assign-best-kitchen.use-case';
import { buildCookingKit } from './cooking-test-kit.fake';
import { cookingTestOrder } from './cooking-test-order.fake';
import { CreateCookingJobUseCase } from './create-cooking-job.use-case';

function setUp(enabled = true) {
  const kit = buildCookingKit();
  const dishes = {
    execute: (ids: readonly string[]) =>
      Promise.resolve(
        ids.map((id) => ({
          id,
          name: { ar: 'مندي', en: 'Mandi' },
          servesPeople: 4,
          cost: Money.of(9_000),
          isActive: true,
        })),
      ),
  };
  const useCase = new CreateCookingJobUseCase(
    kit.jobs,
    {
      isEnabled: (flag: string) =>
        Promise.resolve(enabled && flag === 'kitchens'),
    },
    dishes,
    kit.coverage,
    new AssignBestKitchenUseCase(kit.kitchens),
    kit.audit,
    kit.realtime,
    kit.clock,
  );
  return { ...kit, useCase };
}

describe('CreateCookingJobUseCase', () => {
  it('makes the job of the cooked lines, auto-assigned to the best kitchen, booked and audited', async () => {
    const { useCase, kitchens, audit, emitted } = setUp();
    kitchens.add({ id: 'k1' });

    const job = await useCase.execute(cookingTestOrder());

    expect(job).toMatchObject({
      orderId: 'order-1',
      status: 'assigned',
      assignedBy: 'auto',
      kitchen: { id: 'k1' },
      dueDate: '2026-12-24',
      // 16:00 Riyadh.
      dueAt: new Date('2026-12-24T13:00:00.000Z'),
      quantity: 2,
    });
    expect(job?.items).toEqual([
      {
        orderItemId: 'item-1',
        dishId: 'dish-1',
        dishName: { ar: 'مندي', en: 'Mandi' },
        quantity: 2,
        servings: 8,
        dishCost: Money.of(18_000),
        notes: 'بدون بصل',
      },
    ]);
    expect(kitchens.bookedOf('k1', '2026-12-24')).toBe(2);
    expect(audit.rows).toEqual([
      expect.objectContaining({
        actorId: null,
        action: 'kitchens.job.assigned',
        entityId: job?.id,
      }),
    ]);
    expect(emitted).toHaveLength(1);
  });

  it('makes the job of a cooked product’s line from the product’s own dish (D-7)', async () => {
    const { useCase, kitchens } = setUp();
    kitchens.add({ id: 'k1' });

    const job = await useCase.execute(cookingTestOrder({ cooked: 'product' }));

    expect(job?.items).toEqual([
      {
        orderItemId: 'item-1',
        dishId: 'dish-1',
        dishName: { ar: 'مندي', en: 'Mandi' },
        quantity: 2,
        servings: 8,
        dishCost: Money.of(18_000),
        notes: 'بدون بصل',
      },
    ]);
    expect(job?.status).toBe('assigned');
  });

  it('leaves the job unassigned, unaudited, when no kitchen fits', async () => {
    const { useCase, kitchens, audit } = setUp();
    kitchens.add({ id: 'k1', dailyCapacity: 1 });

    const job = await useCase.execute(cookingTestOrder());

    expect(job).toMatchObject({
      status: 'unassigned',
      kitchen: null,
      assignedBy: null,
    });
    expect(audit.rows).toEqual([]);
  });

  it('makes no job without a cooked line, with the flag off, or a second time', async () => {
    const off = setUp(false);
    expect(await off.useCase.execute(cookingTestOrder())).toBeNull();

    const { useCase, jobs } = setUp();
    expect(
      await useCase.execute(cookingTestOrder({ cooked: false })),
    ).toBeNull();
    await useCase.execute(cookingTestOrder());
    expect(await useCase.execute(cookingTestOrder())).toBeNull();
    expect(jobs.jobs.size).toBe(1);
  });
});
