export const OCCASION_PUBLIC_PRODUCTS = Symbol('OCCASION_PUBLIC_PRODUCTS');

/**
 * Products as the public sees them now. `P` is the catalog's public product, which the
 * domain only passes on (R8: the domain imports no other module).
 */
export interface OccasionPublicProducts<P> {
  /** The product; null when the public can't see it now (unpublished, vendor suspended, deleted). */
  visible(productId: string): Promise<P | null>;
}
