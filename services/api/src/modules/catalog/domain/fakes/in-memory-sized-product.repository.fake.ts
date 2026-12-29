import type { SizedProduct } from '../sized-product.type';
import type { SizedProductFilter } from '../sized-product-filter.type';
import type { SizedProductRepository } from '../ports/sized-product.repository.port';

/** `SizedProductRepository` in memory, for unit tests: `products` newest first. */
export class InMemorySizedProductRepository implements SizedProductRepository {
  readonly products: SizedProduct[] = [];

  list(filter: SizedProductFilter): Promise<SizedProduct[]> {
    return Promise.resolve(
      this.products.filter(
        (product) =>
          (filter.vendorId === undefined ||
            product.vendorId === filter.vendorId) &&
          (filter.productIds === undefined ||
            filter.productIds.includes(product.id)) &&
          (filter.orderType === undefined ||
            product.orderType === filter.orderType) &&
          (filter.status === undefined || product.status === filter.status),
      ),
    );
  }
}
