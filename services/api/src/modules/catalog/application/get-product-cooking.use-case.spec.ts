import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCatalogUseCases } from './catalog-use-cases.fake';
import { UNKNOWN, platformDraft, seedCatalog } from './catalog-test-data.fake';

describe('GetProductCookingUseCase', () => {
  it('reads a product without cook options as an empty list', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    kit.flags.on.add('kitchens');
    const draft = await platformDraft(kit);

    expect(await kit.getCooking.execute(draft.product.id)).toEqual({
      productId: draft.product.id,
      cookOptions: [],
    });
  });

  it('answers NOT_FOUND for no such product, and FEATURE_DISABLED while kitchens are off', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const draft = await platformDraft(kit);

    await expect(
      kit.getCooking.execute(draft.product.id),
    ).rejects.toMatchObject({ code: ErrorCode.FEATURE_DISABLED });
    kit.flags.on.add('kitchens');
    await expect(kit.getCooking.execute(UNKNOWN)).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
