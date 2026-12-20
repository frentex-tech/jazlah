import type { ProductRating } from '../product-rating.type';

/** Injection token of the ProductRatings port. */
export const PRODUCT_RATINGS = Symbol('PRODUCT_RATINGS');

/** The rating counters kept on each product (RAT-API-1). */
export interface ProductRatings {
  /** Each product's ratings by id, or null while the `ratings` flag is off (cards show none). */
  shownOf(
    productIds: readonly string[],
  ): Promise<ReadonlyMap<string, ProductRating> | null>;

  /** Adds one rating of `stars` to each product, in one atomic increment per row (joins the open transaction). */
  add(productIds: readonly string[], stars: number): Promise<void>;
}
