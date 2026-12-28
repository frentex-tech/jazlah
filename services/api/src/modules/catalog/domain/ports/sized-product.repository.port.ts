import type { SizedProduct } from '../sized-product.type';
import type { SizedProductFilter } from '../sized-product-filter.type';

/** Injection token of the SizedProductRepository. */
export const SIZED_PRODUCT_REPOSITORY = Symbol('SIZED_PRODUCT_REPOSITORY');

/** Products with their sizes (tables `products`, `product_sizes`, `product_images`), whatever their state; reads only. */
export interface SizedProductRepository {
  /** Those matching every filter given, newest first. */
  list(filter: SizedProductFilter): Promise<SizedProduct[]>;
}
