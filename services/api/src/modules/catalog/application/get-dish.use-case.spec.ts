import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCatalogUseCases } from './catalog-use-cases.fake';
import { UNKNOWN, seedDish } from './catalog-test-data.fake';

describe('GetDishUseCase', () => {
  it('reads one dish with how many kitchens cook it', async () => {
    const kit = buildCatalogUseCases();
    kit.flags.on.add('kitchens');
    const id = await seedDish(kit, 'مندي');
    kit.kitchenCounts.counts.set(id, 2);

    const view = await kit.getDish.execute(id);

    expect(view.dish.id).toBe(id);
    expect(view.kitchensCount).toBe(2);
  });

  it('answers NOT_FOUND for no such dish, and FEATURE_DISABLED while kitchens are off', async () => {
    const kit = buildCatalogUseCases();
    const id = await seedDish(kit, 'مندي');

    await expect(kit.getDish.execute(id)).rejects.toMatchObject({
      code: ErrorCode.FEATURE_DISABLED,
    });
    kit.flags.on.add('kitchens');
    await expect(kit.getDish.execute(UNKNOWN)).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
