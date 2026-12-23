import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { buildCatalogUseCases } from './catalog-use-cases.fake';
import {
  ADMIN,
  UNKNOWN,
  platformDraft,
  seedCatalog,
  seedDish,
  vendorDraft,
} from './catalog-test-data.fake';

async function setUp() {
  const kit = buildCatalogUseCases();
  seedCatalog(kit);
  kit.flags.on.add('kitchens');
  const kabsa = await seedDish(kit, 'كبسة');
  const mandi = await seedDish(kit, 'مندي', false);
  const carcass = await platformDraft(kit);
  return { kit, kabsa, mandi, productId: carcass.product.id };
}

describe('ReplaceProductCookingUseCase', () => {
  it('replaces the whole list on a JAZLA product, audited, and answers what a read gives', async () => {
    const { kit, kabsa, mandi, productId } = await setUp();
    await kit.replaceCooking.execute({
      actorId: ADMIN,
      productId,
      cookOptions: [{ dishId: kabsa, extraPrice: Money.of(1) }],
    });

    const saved = await kit.replaceCooking.execute({
      actorId: ADMIN,
      productId,
      cookOptions: [
        { dishId: mandi, extraPrice: Money.of(6_000) },
        { dishId: kabsa, extraPrice: Money.of(5_000) },
      ],
    });

    expect(
      saved.cookOptions.map((option) => [
        option.dishId,
        option.extraPrice.halalas,
        option.isActive,
      ]),
    ).toEqual([
      [kabsa, 5_000, true],
      [mandi, 6_000, false],
    ]);
    expect(saved).toEqual(await kit.getCooking.execute(productId));
    expect(kit.audit.rows.map((row) => row.action)).toEqual([
      'catalog.product.cooking_updated',
      'catalog.product.cooking_updated',
    ]);
  });

  it('refuses a vendor product and a cooked product: COOKING_PLATFORM_ONLY', async () => {
    const { kit, kabsa } = await setUp();
    const vendors = await vendorDraft(kit);
    const cooked = await platformDraft(kit, {
      orderType: 'cooked',
      dishId: kabsa,
    });

    for (const productId of [vendors.product.id, cooked.product.id]) {
      await expect(
        kit.replaceCooking.execute({
          actorId: ADMIN,
          productId,
          cookOptions: [],
        }),
      ).rejects.toMatchObject({ code: ErrorCode.COOKING_PLATFORM_ONLY });
    }
    expect(kit.audit.rows).toEqual([]);
  });

  it('refuses a dish named twice, and an unknown dish or product', async () => {
    const { kit, kabsa, productId } = await setUp();
    const option = { dishId: kabsa, extraPrice: Money.of(5_000) };

    await expect(
      kit.replaceCooking.execute({
        actorId: ADMIN,
        productId,
        cookOptions: [option, option],
      }),
    ).rejects.toMatchObject({ code: ErrorCode.VALIDATION_FAILED });
    await expect(
      kit.replaceCooking.execute({
        actorId: ADMIN,
        productId,
        cookOptions: [{ ...option, dishId: UNKNOWN }],
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
      details: { field: 'cookOptions.0.dishId' },
    });
    await expect(
      kit.replaceCooking.execute({
        actorId: ADMIN,
        productId: UNKNOWN,
        cookOptions: [],
      }),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect((await kit.getCooking.execute(productId)).cookOptions).toEqual([]);
  });

  it('answers FEATURE_DISABLED while kitchens are off', async () => {
    const { kit, productId } = await setUp();
    kit.flags.on.clear();

    await expect(
      kit.replaceCooking.execute({
        actorId: ADMIN,
        productId,
        cookOptions: [],
      }),
    ).rejects.toMatchObject({ code: ErrorCode.FEATURE_DISABLED });
  });
});
