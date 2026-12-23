import { ReadCatalogNamesUseCase } from './read-catalog-names.use-case';
import {
  CATEGORY,
  CUT,
  seedCatalog,
  UNKNOWN,
  VENDOR,
  vendorDraft,
} from './catalog-test-data.fake';
import { buildCatalogUseCases } from './catalog-use-cases.fake';

const INACTIVE = '00000000-0000-4000-8000-0000000000c9';

describe('ReadCatalogNamesUseCase', () => {
  it('names a draft product and an inactive category, leaving unknown ids out', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const draft = await vendorDraft(kit);
    kit.lists.seed('categories', INACTIVE, false);
    const names = new ReadCatalogNamesUseCase(kit.products, kit.lists);

    expect(await names.execute('product', [draft.product.id, UNKNOWN])).toEqual(
      [{ id: draft.product.id, name: draft.product.name, vendorId: VENDOR }],
    );
    expect(
      (await names.execute('category', [CATEGORY, INACTIVE, UNKNOWN])).map(
        (item) => [item.id, item.vendorId],
      ),
    ).toEqual([
      [CATEGORY, null],
      [INACTIVE, null],
    ]);
  });

  it('names cutting styles, an inactive one too', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    kit.lists.seed('cutting_styles', INACTIVE, false);
    const names = new ReadCatalogNamesUseCase(kit.products, kit.lists);

    expect(
      (await names.execute('cutting_style', [CUT, INACTIVE, UNKNOWN])).map(
        (item) => item.id,
      ),
    ).toEqual([CUT, INACTIVE]);
  });
});
