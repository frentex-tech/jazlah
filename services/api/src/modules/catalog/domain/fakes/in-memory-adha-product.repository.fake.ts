import type { AdhaProduct } from '../adha-product.type';
import type { AdhaProductFilter } from '../adha-product-filter.type';
import type { AdhaProductRepository } from '../ports/adha-product.repository.port';

/** `AdhaProductRepository` in memory, for unit tests: `products` in creation order. */
export class InMemoryAdhaProductRepository implements AdhaProductRepository {
  readonly products: AdhaProduct[] = [];

  list(filter: AdhaProductFilter): Promise<AdhaProduct[]> {
    return Promise.resolve(
      this.products.filter(
        (product) =>
          (filter.vendorId === undefined ||
            product.vendorId === filter.vendorId) &&
          (filter.productIds === undefined ||
            filter.productIds.includes(product.id)),
      ),
    );
  }
}
