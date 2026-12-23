import { CatalogOccasionPlatformProducts } from './catalog-occasion-platform-products';

const PLATFORM = 'vendor-platform';

function products(platformId: string | null) {
  return new CatalogOccasionPlatformProducts(
    { platformVendorId: () => Promise.resolve(platformId) },
    {
      execute: (_kind: 'product' | 'category', ids: readonly string[]) =>
        Promise.resolve(
          ids.flatMap((id) =>
            id === 'unknown'
              ? []
              : [
                  {
                    id,
                    name: { ar: id, en: id },
                    vendorId: id === 'product-other' ? 'vendor-2' : PLATFORM,
                  },
                ],
          ),
        ),
    },
  );
}

it.each([
  [['product-1', 'product-2'], PLATFORM, true],
  [['product-1', 'product-other'], PLATFORM, false],
  [['unknown'], PLATFORM, false],
  [['product-1'], null, false],
])('%j with platform vendor %s → %s', async (ids, platformId, expected) => {
  await expect(products(platformId).allPlatformProducts(ids)).resolves.toBe(
    expected,
  );
});
