import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { buildCatalogUseCases } from './catalog-use-cases.fake';
import { ADMIN, UNKNOWN, seedDish } from './catalog-test-data.fake';

describe('UpdateDishUseCase', () => {
  it('changes only the fields sent, with the kitchen count, audited', async () => {
    const kit = buildCatalogUseCases();
    kit.flags.on.add('kitchens');
    const id = await seedDish(kit, 'مندي');
    kit.kitchenCounts.counts.set(id, 3);

    const view = await kit.updateDish.execute({
      actorId: ADMIN,
      dishId: id,
      changes: { isActive: false, cost: Money.of(9_500) },
    });

    expect(view.dish).toMatchObject({
      id,
      name: { ar: 'مندي', en: 'مندي' },
      servesPeople: 4,
      isActive: false,
    });
    expect(view.dish.cost.halalas).toBe(9_500);
    expect(view.kitchensCount).toBe(3);
    expect(kit.audit.rows).toEqual([
      {
        actorId: ADMIN,
        action: 'catalog.dish.updated',
        entity: 'dish',
        entityId: id,
      },
    ]);
  });

  it('answers NOT_FOUND for no such dish', async () => {
    const kit = buildCatalogUseCases();
    kit.flags.on.add('kitchens');

    await expect(
      kit.updateDish.execute({
        actorId: ADMIN,
        dishId: UNKNOWN,
        changes: { servesPeople: 2 },
      }),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect(kit.audit.rows).toEqual([]);
  });

  it('refuses the name of another dish: DISH_NAME_TAKEN', async () => {
    const kit = buildCatalogUseCases();
    kit.flags.on.add('kitchens');
    await seedDish(kit, 'مندي');
    const kabsa = await seedDish(kit, 'كبسة');

    await expect(
      kit.updateDish.execute({
        actorId: ADMIN,
        dishId: kabsa,
        changes: { name: { ar: 'مندي', en: 'Kabsa' } },
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.DISH_NAME_TAKEN,
      details: { field: 'ar' },
    });
  });

  it('answers FEATURE_DISABLED while kitchens are off', async () => {
    const kit = buildCatalogUseCases();
    const id = await seedDish(kit, 'مندي');

    await expect(
      kit.updateDish.execute({
        actorId: ADMIN,
        dishId: id,
        changes: { isActive: false },
      }),
    ).rejects.toMatchObject({ code: ErrorCode.FEATURE_DISABLED });
  });
});
