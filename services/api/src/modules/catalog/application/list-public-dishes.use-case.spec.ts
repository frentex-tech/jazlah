import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCatalogUseCases } from './catalog-use-cases.fake';
import { seedDish } from './catalog-test-data.fake';

describe('ListPublicDishesUseCase', () => {
  it('lists the active dishes on sale that some active kitchen cooks, by name', async () => {
    const kit = buildCatalogUseCases();
    kit.flags.on.add('kitchens');
    const mandi = await seedDish(kit, 'مندي');
    const kabsa = await seedDish(kit, 'كبسة');
    const uncooked = await seedDish(kit, 'مظبي');
    const unsold = await seedDish(kit, 'مضغوط');
    kit.dishes.withPublicProducts = new Set([mandi, kabsa, uncooked]);
    kit.cookable.cookable = new Set([mandi, kabsa, unsold]);

    const dishes = await kit.listPublicDishes.execute();

    expect(dishes.map((dish) => dish.id)).toEqual([kabsa, mandi]);
  });

  it('answers FEATURE_DISABLED while kitchens are off', async () => {
    const kit = buildCatalogUseCases();

    await expect(kit.listPublicDishes.execute()).rejects.toMatchObject({
      code: ErrorCode.FEATURE_DISABLED,
      details: { feature: 'kitchens' },
    });
  });
});
