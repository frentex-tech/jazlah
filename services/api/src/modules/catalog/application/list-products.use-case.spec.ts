import { buildCatalogUseCases } from './catalog-use-cases.fake';
import {
  CATEGORY,
  IMAGE,
  OTHER_VENDOR,
  VENDOR,
  seedCatalog,
  vendorDraft,
} from './catalog-test-data.fake';
import type { CatalogKit } from './catalog-use-cases.fake';

const page = { cursor: null, limit: 20 };

describe('ListProductsUseCase', () => {
  it("lists a vendor's own products only, whatever vendor filter is passed", async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const mine = await vendorDraft(kit);

    const own = await kit.listProducts.execute(
      { kind: 'vendor', vendorId: VENDOR },
      { vendorId: OTHER_VENDOR },
      page,
    );
    const other = await kit.listProducts.execute(
      { kind: 'vendor', vendorId: OTHER_VENDOR },
      {},
      page,
    );

    expect(own.items.map((card) => card.summary.id)).toEqual([mine.product.id]);
    expect(own.items[0]).toMatchObject({
      coverUrl: `https://cdn.example.invalid/${IMAGE}`,
      vendorName: { en: 'Al Nokhba' },
    });
    expect(other.items).toEqual([]);
  });

  it('gives admins the review queue: products under review, of any vendor', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const waiting = await vendorDraft(kit);
    await vendorDraft(kit);
    await kit.submitProduct.execute({
      vendorId: VENDOR,
      productId: waiting.product.id,
    });

    const queue = await kit.listProducts.execute(
      { kind: 'any' },
      { status: 'pending_review' },
      page,
    );

    expect(queue.items.map((card) => card.summary.id)).toEqual([
      waiting.product.id,
    ]);
  });

  describe('the admins’ list', () => {
    const name = (en: string) => ({ name: { ar: en, en } });

    /**
     * Two categories, the one created later shown first, and four drafts created
     * alternately: `late` 1, `first` 1, `late` 2, `first` 2.
     */
    async function twoCategories(kit: CatalogKit) {
      seedCatalog(kit);
      const first = await kit.lists.create('categories', {
        name: { ar: 'الذبائح', en: 'Carcasses' },
        sortOrder: 1,
      });
      await kit.lists.update('categories', CATEGORY, { sortOrder: 5 });
      const drafts = [];
      for (const [categoryId, en] of [
        [CATEGORY, 'Late lamb one'],
        [first.id, 'First camel one'],
        [CATEGORY, 'Late lamb two'],
        [first.id, 'First camel two'],
      ] as const) {
        const draft = await vendorDraft(kit, { categoryId, ...name(en) });
        drafts.push(draft.product.id);
      }
      const [lateOne, firstOne, lateTwo, firstTwo] = drafts;
      return { kit, first: first.id, lateOne, firstOne, lateTwo, firstTwo };
    }

    /** Every page of the admins' list, `limit` at a time. */
    async function allPages(
      kit: CatalogKit,
      filter: Parameters<CatalogKit['listProducts']['execute']>[1],
      limit: number,
    ): Promise<string[]> {
      const ids: string[] = [];
      let cursor: { createdAt: Date; id: string } | null = null;
      do {
        const result = await kit.listProducts.execute({ kind: 'any' }, filter, {
          cursor,
          limit,
        });
        ids.push(...result.items.map((card) => card.summary.id));
        cursor = result.nextCursor;
      } while (cursor !== null);
      return ids;
    }

    it('follows the categories’ display order, newest first inside one, on every page size', async () => {
      const data = await twoCategories(buildCatalogUseCases());
      const expected = [
        data.firstTwo,
        data.firstOne,
        data.lateTwo,
        data.lateOne,
      ];

      for (const limit of [1, 2, 3, 20]) {
        expect(await allPages(data.kit, {}, limit)).toEqual(expected);
      }
    });

    it('filters by category and by text across pages', async () => {
      const data = await twoCategories(buildCatalogUseCases());

      expect(await allPages(data.kit, { categoryId: data.first }, 1)).toEqual([
        data.firstTwo,
        data.firstOne,
      ]);
      expect(await allPages(data.kit, { text: 'one' }, 1)).toEqual([
        data.firstOne,
        data.lateOne,
      ]);
      expect(
        await allPages(data.kit, { text: 'camel', categoryId: CATEGORY }, 1),
      ).toEqual([]);
    });

    it('keeps the review queue newest first across categories', async () => {
      const data = await twoCategories(buildCatalogUseCases());
      for (const productId of [data.lateOne, data.firstOne, data.lateTwo]) {
        await data.kit.submitProduct.execute({ vendorId: VENDOR, productId });
      }

      expect(await allPages(data.kit, { status: 'pending_review' }, 2)).toEqual(
        [data.lateTwo, data.firstOne, data.lateOne],
      );
    });

    it('keeps a vendor’s own list newest first', async () => {
      const data = await twoCategories(buildCatalogUseCases());

      const own = await data.kit.listProducts.execute(
        { kind: 'vendor', vendorId: VENDOR },
        {},
        page,
      );

      expect(own.items.map((card) => card.summary.id)).toEqual([
        data.firstTwo,
        data.lateTwo,
        data.firstOne,
        data.lateOne,
      ]);
    });
  });
});
