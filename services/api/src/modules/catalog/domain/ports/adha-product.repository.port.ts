import type { AdhaProduct } from '../adha-product.type';
import type { AdhaProductFilter } from '../adha-product-filter.type';

/** Injection token of the AdhaProductRepository. */
export const ADHA_PRODUCT_REPOSITORY = Symbol('ADHA_PRODUCT_REPOSITORY');

/** The products of order type `adha` (table `products`), whatever their state; reads only. */
export interface AdhaProductRepository {
  /** Those matching every filter given, oldest first. */
  list(filter: AdhaProductFilter): Promise<AdhaProduct[]>;
}
