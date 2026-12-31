import { ADMIN, platformDraft, seedDish } from './catalog-test-data.fake';
import { Money } from '@common/money/money';
import { buildCatalogUseCases } from './catalog-use-cases.fake';
import {
  CATEGORY,
  MEAT_TYPE,
  OTHER_VENDOR,
  VENDOR,
  publishedVendorProduct,
  seedCatalog,
  vendorDraft,
} from './catalog-test-data.fake';

const page = { cursor: null, limit: 20 };

describe('ListPublicProductsUseCase', () => {
  it('lists published products with their vendor name, hiding unpublished ones', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const live = await publishedVendorProduct(kit);
    await vendorDraft(kit);

    const result = await kit.listPublicProducts.execute({}, page);

    expect(result.items.map((card) => card.summary.id)).toEqual([
      live.product.id,
    ]);
    expect(result.items[0]?.vendorName).toEqual({
      ar: 'ملحمة النخبة',
      en: 'Al Nokhba',
    });
    // What the 950.00 buys: its own size's weight.
    const size = live.product.sizes[0];
    expect(result.items[0]?.summary.minPriceWeightGrams).toBe(
      size.approxWeightGrams,
    );
    // The cheapest order: 950.00 size + 15.00 required cutting (QA6 H-1).
    expect(result.items[0]?.pointsToEarn).toBe(965);

    kit.points.shown = false;
    const off = await kit.listPublicProducts.execute({}, page);
    expect(off.items[0]?.pointsToEarn).toBeNull();
  });

  it('filters by category, vendor, meat type and price range', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const live = await publishedVendorProduct(kit);
    const list = (
      filter: Parameters<typeof kit.listPublicProducts.execute>[0],
    ) =>
      kit.listPublicProducts
        .execute(filter, page)
        .then((result) => result.items.map((card) => card.summary.id));

    expect(await list({ categoryId: CATEGORY })).toEqual([live.product.id]);
    expect(await list({ vendorId: VENDOR })).toEqual([live.product.id]);
    expect(await list({ vendorId: OTHER_VENDOR })).toEqual([]);
    expect(await list({ meatTypeId: MEAT_TYPE })).toEqual([live.product.id]);
    expect(
      await list({ minPrice: Money.of(95_000), maxPrice: Money.of(95_000) }),
    ).toEqual([live.product.id]);
    expect(await list({ minPrice: Money.of(95_001) })).toEqual([]);
    expect(await list({ maxPrice: Money.of(94_999) })).toEqual([]);
  });

  it('searches the name in both languages, normalised, with the other filters', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const live = await publishedVendorProduct(kit);
    const list = (
      filter: Parameters<typeof kit.listPublicProducts.execute>[0],
    ) =>
      kit.listPublicProducts
        .execute(filter, page)
        .then((result) => result.items.map((card) => card.summary.id));

    expect(await list({ text: 'NAIMI' })).toEqual([live.product.id]);
    expect(await list({ text: 'نعيمى' })).toEqual([live.product.id]);
    expect(await list({ text: 'نَعيمي', categoryId: CATEGORY })).toEqual([
      live.product.id,
    ]);
    expect(await list({ text: 'naimi', vendorId: OTHER_VENDOR })).toEqual([]);
    expect(await list({ text: 'goat' })).toEqual([]);
    expect(await list({ text: 'lamb naimi' })).toEqual([live.product.id]);
    expect(await list({ text: 'naimi goat' })).toEqual([]);
    expect(await list({ text: 'n a' })).toEqual([]);
    // Only marks: nothing is left to match, so nothing matches.
    expect(await list({ text: 'ًـ' })).toEqual([]);
  });

  it('filters by order type and dish, and says when cooked cards can arrive (KIT-API-1)', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    kit.flags.on.add('kitchens');
    const dishId = await seedDish(kit, 'مندي');
    const meat = await publishedVendorProduct(kit);
    const cooked = await platformDraft(kit, { orderType: 'cooked', dishId });
    await kit.publishPlatformProduct.execute({
      actorId: ADMIN,
      productId: cooked.product.id,
    });
    const ids = async (
      filter: Parameters<typeof kit.listPublicProducts.execute>[0],
    ) =>
      (await kit.listPublicProducts.execute(filter, page)).items.map(
        (card) => card.summary.id,
      );

    expect(await ids({ orderType: 'cooked' })).toEqual([cooked.product.id]);
    expect(await ids({ orderType: 'ready_meat' })).toEqual([meat.product.id]);
    expect(await ids({ dishId })).toEqual([cooked.product.id]);
    expect(await ids({ dishId: VENDOR })).toEqual([]);

    const cards = (await kit.listPublicProducts.execute({}, page)).items;
    const of = (id: string) => cards.find((card) => card.summary.id === id);
    expect(of(cooked.product.id)?.cookReadiness).toEqual({
      date: '2026-12-24',
      readyInMinutes: 1_080,
      sameDayCutoff: '18:00',
    });
    expect(of(cooked.product.id)?.summary.dish?.servesPeople).toBe(4);
    expect(of(meat.product.id)?.cookReadiness).toBeNull();
  });
});
