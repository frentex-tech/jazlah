import type { SizedProduct } from '@modules/catalog';
import { CatalogReservedAnimalCatalog } from './catalog-reserved-animal-catalog';

describe('CatalogReservedAnimalCatalog', () => {
  const size = (id: string, isAvailable = true) => ({
    id,
    approxWeightGrams: 38_500,
    isAvailable,
    tag: null,
  });
  const product = (
    id: string,
    isAvailable: boolean,
    sizes: SizedProduct['sizes'],
    isWholeAnimal = true,
  ): SizedProduct => ({
    id,
    vendorId: 'v1',
    status: 'published',
    orderType: 'ready_meat',
    isAvailable,
    isWholeAnimal,
    name: { ar: id, en: id },
    coverMediaId: null,
    sizes,
  });

  it('offers only switched-on products and sizes for registration (#1061)', async () => {
    const asked: unknown[] = [];
    const catalog = new CatalogReservedAnimalCatalog(
      {
        execute: (filter) => {
          asked.push(filter);
          return Promise.resolve([
            product('on', true, [size('s-on'), size('s-off', false)]),
            product('off', false, [size('s-x')]),
          ]);
        },
      },
      { getPublicUrls: () => Promise.resolve(new Map()) },
    );

    const offered = await catalog.carcassProductsOf('v1');

    expect(asked).toEqual([
      { vendorId: 'v1', orderType: 'ready_meat', status: 'published' },
    ]);
    expect(offered.map((p) => [p.id, p.sizes.map((s) => s.id)])).toEqual([
      ['on', ['s-on']],
    ]);
  });

  it('offers only products of a category marked as whole animals, never minced meat or cuts (P5U-3)', async () => {
    const catalog = new CatalogReservedAnimalCatalog(
      {
        execute: () =>
          Promise.resolve([
            product('naimi-whole', true, [size('s1')]),
            product('minced', true, [size('s2')], false),
          ]),
      },
      { getPublicUrls: () => Promise.resolve(new Map()) },
    );

    const offered = await catalog.carcassProductsOf('v1');

    expect(offered.map((p) => p.id)).toEqual(['naimi-whole']);
  });
});
