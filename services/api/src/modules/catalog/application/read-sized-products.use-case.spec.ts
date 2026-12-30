import type { SizedProduct } from '../domain/sized-product.type';
import { InMemorySizedProductRepository } from '../domain/fakes/in-memory-sized-product.repository.fake';
import { ReadSizedProductsUseCase } from './read-sized-products.use-case';

describe('ReadSizedProductsUseCase', () => {
  const product = (
    id: string,
    vendorId: string,
    status: SizedProduct['status'] = 'published',
  ): SizedProduct => ({
    id,
    vendorId,
    status,
    orderType: 'ready_meat',
    isAvailable: true,
    isWholeAnimal: true,
    name: { ar: id, en: id },
    coverMediaId: null,
    sizes: [
      {
        id: `${id}-s`,
        approxWeightGrams: 20_000,
        isAvailable: true,
        tag: null,
      },
    ],
  });

  it('reads by vendor, ids, order type and status', async () => {
    const repository = new InMemorySizedProductRepository();
    repository.products.push(
      product('p1', 'v1'),
      product('p2', 'v1', 'draft'),
      { ...product('p3', 'v1'), orderType: 'adha' },
      product('p4', 'v2'),
    );
    const useCase = new ReadSizedProductsUseCase(repository);
    const ids = (list: SizedProduct[]) => list.map((item) => item.id);

    expect(
      ids(
        await useCase.execute({
          vendorId: 'v1',
          orderType: 'ready_meat',
          status: 'published',
        }),
      ),
    ).toEqual(['p1']);
    expect(ids(await useCase.execute({ productIds: ['p4', 'p9'] }))).toEqual([
      'p4',
    ]);
  });
});
