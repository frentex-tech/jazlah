import { ErrorCode } from '@common/errors/error-code.enum';
import { encodePageCursor } from '@common/pagination/encode-page-cursor';
import { decodePageCursor } from '@common/pagination/decode-page-cursor';
import { buildCatalogUseCases } from './catalog-use-cases.fake';
import { seedDish } from './catalog-test-data.fake';

describe('ListDishesUseCase', () => {
  it('lists by Arabic name, page after page, with kitchen counts (0 when none)', async () => {
    const kit = buildCatalogUseCases();
    kit.flags.on.add('kitchens');
    const mandi = await seedDish(kit, 'مندي');
    const kabsa = await seedDish(kit, 'كبسة');
    const madhbi = await seedDish(kit, 'مظبي');
    kit.kitchenCounts.counts.set(kabsa, 1);

    const first = await kit.listDishes.execute({}, { cursor: null, limit: 2 });
    expect(first.items.map((view) => view.dish.id)).toEqual([kabsa, madhbi]);
    expect(first.items.map((view) => view.kitchensCount)).toEqual([1, 0]);
    expect(first.nextCursor).not.toBeNull();

    // As the API reads it back from the opaque cursor.
    const cursor = decodePageCursor(
      encodePageCursor(first.nextCursor ?? { createdAt: new Date(), id: '' }),
    );
    const second = await kit.listDishes.execute({}, { cursor, limit: 2 });
    expect(second.items.map((view) => view.dish.id)).toEqual([mandi]);
    expect(second.nextCursor).toBeNull();
  });

  it('filters active or inactive dishes', async () => {
    const kit = buildCatalogUseCases();
    kit.flags.on.add('kitchens');
    const mandi = await seedDish(kit, 'مندي');
    const kabsa = await seedDish(kit, 'كبسة', false);
    const page = { cursor: null, limit: 20 };

    const ids = async (isActive: boolean) =>
      (await kit.listDishes.execute({ isActive }, page)).items.map(
        (view) => view.dish.id,
      );
    expect(await ids(true)).toEqual([mandi]);
    expect(await ids(false)).toEqual([kabsa]);
  });

  it('answers FEATURE_DISABLED while kitchens are off', async () => {
    const kit = buildCatalogUseCases();

    await expect(
      kit.listDishes.execute({}, { cursor: null, limit: 20 }),
    ).rejects.toMatchObject({ code: ErrorCode.FEATURE_DISABLED });
  });
});
