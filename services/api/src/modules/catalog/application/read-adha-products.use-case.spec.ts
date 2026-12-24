import type { AdhaProduct } from '../domain/adha-product.type';
import { InMemoryAdhaProductRepository } from '../domain/fakes/in-memory-adha-product.repository.fake';
import { ReadAdhaProductsUseCase } from './read-adha-products.use-case';

describe('ReadAdhaProductsUseCase', () => {
  const product = (id: string, vendorId: string): AdhaProduct => ({
    id,
    vendorId,
    isVisible: true,
    meatType: null,
    cuts: [],
  });

  it('reads by vendor, by ids, or every one', async () => {
    const repository = new InMemoryAdhaProductRepository();
    repository.products.push(
      product('p1', 'v1'),
      product('p2', 'v1'),
      product('p3', 'v2'),
    );
    const useCase = new ReadAdhaProductsUseCase(repository);

    const ids = (list: AdhaProduct[]) => list.map((item) => item.id);
    expect(ids(await useCase.execute({ vendorId: 'v1' }))).toEqual([
      'p1',
      'p2',
    ]);
    expect(ids(await useCase.execute({ productIds: ['p3', 'p9'] }))).toEqual([
      'p3',
    ]);
    expect(ids(await useCase.execute())).toEqual(['p1', 'p2', 'p3']);
  });
});
