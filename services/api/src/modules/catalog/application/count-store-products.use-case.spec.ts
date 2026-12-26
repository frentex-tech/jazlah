import { buildCatalogUseCases } from './catalog-use-cases.fake';
import { CountStoreProductsUseCase } from './count-store-products.use-case';
it('has no published or total products for an empty catalog', async () => {
  const { products } = buildCatalogUseCases();
  expect(
    await new CountStoreProductsUseCase(products).execute('empty'),
  ).toEqual({ total: 0, published: 0 });
});
