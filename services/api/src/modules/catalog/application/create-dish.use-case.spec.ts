import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { buildCatalogUseCases } from './catalog-use-cases.fake';
import { ADMIN } from './catalog-test-data.fake';

const MANDI = {
  name: { ar: 'مندي لحم', en: 'Lamb mandi' },
  servesPeople: 4,
  cost: Money.of(9_000),
};

describe('CreateDishUseCase', () => {
  it('adds an active dish with its kitchen count, audited', async () => {
    const kit = buildCatalogUseCases();
    kit.flags.on.add('kitchens');

    const view = await kit.createDish.execute({ actorId: ADMIN, dish: MANDI });

    expect(view.dish).toMatchObject({ ...MANDI, isActive: true });
    expect(view.kitchensCount).toBe(0);
    expect(kit.audit.rows).toEqual([
      {
        actorId: ADMIN,
        action: 'catalog.dish.created',
        entity: 'dish',
        entityId: view.dish.id,
      },
    ]);
  });

  it('refuses a name another dish has, whatever the letter case: DISH_NAME_TAKEN with the field', async () => {
    const kit = buildCatalogUseCases();
    kit.flags.on.add('kitchens');
    await kit.createDish.execute({ actorId: ADMIN, dish: MANDI });

    await expect(
      kit.createDish.execute({
        actorId: ADMIN,
        dish: { ...MANDI, name: { ar: 'مندي آخر', en: 'LAMB MANDI' } },
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.DISH_NAME_TAKEN,
      details: { field: 'en' },
    });
  });

  it('answers FEATURE_DISABLED while kitchens are off, adding nothing', async () => {
    const kit = buildCatalogUseCases();

    await expect(
      kit.createDish.execute({ actorId: ADMIN, dish: MANDI }),
    ).rejects.toMatchObject({
      code: ErrorCode.FEATURE_DISABLED,
      details: { feature: 'kitchens' },
    });
    expect(kit.dishes.rows).toEqual([]);
  });
});
