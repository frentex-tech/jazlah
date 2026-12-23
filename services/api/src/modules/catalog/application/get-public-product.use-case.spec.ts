import { platformDraft, seedDish } from './catalog-test-data.fake';
import { ADMIN } from './catalog-test-data.fake';
import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCatalogUseCases } from './catalog-use-cases.fake';
import {
  CATEGORY,
  CUT,
  IMAGE,
  OTHER_CUT,
  VENDOR,
  publishedVendorProduct,
  seedCatalog,
} from './catalog-test-data.fake';

describe('GetPublicProductUseCase', () => {
  it('reads a visible product with its options, images and vendor name', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const live = await publishedVendorProduct(kit);

    const view = await kit.getPublicProduct.execute(live.product.id);

    expect(view.product.cuttings).toHaveLength(1);
    expect(view.imageUrls.get(IMAGE)).toBe(
      `https://cdn.example.invalid/${IMAGE}`,
    );
    expect(view.vendorName).toEqual({ ar: 'ملحمة النخبة', en: 'Al Nokhba' });
    expect(view.incompatiblePairs).toEqual([]);
  });

  it('carries its rating, none while the ratings flag is off', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const live = await publishedVendorProduct(kit);
    await kit.ratings.add([live.product.id], 4);
    await kit.ratings.add([live.product.id], 5);

    const view = await kit.getPublicProduct.execute(live.product.id);
    expect(view.rating).toEqual({ avg: 4.5, count: 2 });

    kit.ratings.shown = false;
    const off = await kit.getPublicProduct.execute(live.product.id);
    expect(off.rating).toBeNull();
  });

  it('carries the points its cheapest order earns, none while the loyalty flag is off (LOY-API-1, QA6 H-1)', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const live = await publishedVendorProduct(kit);

    const view = await kit.getPublicProduct.execute(live.product.id);
    // 950.00 SAR size + 15.00 SAR for its only (so required) cutting, one point per riyal in the fake rule.
    expect(view.pointsToEarn).toBe(965);

    kit.points.shown = false;
    const off = await kit.getPublicProduct.execute(live.product.id);
    expect(off.pointsToEarn).toBeNull();
  });

  it('lists the rules among the cutting styles and packagings it offers, only those', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const live = await publishedVendorProduct(kit);
    await kit.createIncompatibility.execute(CUT, 'trays');
    await kit.createIncompatibility.execute(CUT, 'vacuum');
    await kit.createIncompatibility.execute(OTHER_CUT, 'trays');

    const view = await kit.getPublicProduct.execute(live.product.id);

    expect(view.incompatiblePairs).toEqual([
      { cuttingStyleId: CUT, packaging: 'trays' },
    ]);
  });

  it('reads an unavailable product, marked so', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const live = await publishedVendorProduct(kit);
    await kit.setAvailability.execute({
      scope: { kind: 'vendor', vendorId: VENDOR },
      productId: live.product.id,
      isAvailable: false,
      sizes: [],
    });

    const view = await kit.getPublicProduct.execute(live.product.id);

    expect(view.product.isAvailable).toBe(false);
  });

  it('answers NOT_FOUND when its vendor is suspended or its category inactive', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const live = await publishedVendorProduct(kit);
    const read = () => kit.getPublicProduct.execute(live.product.id);

    kit.products.suspendedVendors.add(VENDOR);
    await expect(read()).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    kit.products.suspendedVendors.clear();
    await kit.updateReferenceItem.execute(
      'categories',
      CATEGORY,
      {
        isActive: false,
      },
      ADMIN,
    );
    await expect(read()).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
  });

  it('says when a product that can be cooked can arrive, and nothing for another (KIT-API-1)', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    kit.flags.on.add('kitchens');
    const dishId = await seedDish(kit, 'مندي');
    const live = await publishedVendorProduct(kit);
    expect(
      (await kit.getPublicProduct.execute(live.product.id)).cookReadiness,
    ).toBeNull();

    const cooked = await platformDraft(kit, { orderType: 'cooked', dishId });
    await kit.publishPlatformProduct.execute({
      actorId: ADMIN,
      productId: cooked.product.id,
    });
    // 2026-12-23 22:00 Riyadh to 2026-12-24 16:00 Riyadh: 18 hours.
    expect(
      (await kit.getPublicProduct.execute(cooked.product.id)).cookReadiness,
    ).toEqual({
      date: '2026-12-24',
      readyInMinutes: 1_080,
      sameDayCutoff: '18:00',
    });

    kit.cookSchedule.day = {
      earliestDate: null,
      windowStart: null,
      sameDayCutoff: '18:00',
    };
    expect(
      (await kit.getPublicProduct.execute(cooked.product.id)).cookReadiness,
    ).toBeNull();
  });
});
