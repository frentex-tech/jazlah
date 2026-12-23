import type { OccasionPublicProducts } from '../ports/occasion-public-products.port';

/** OccasionPublicProducts from fixed products (unit tests only); `failure` makes every read fail. */
export class FixedOccasionPublicProducts<
  P,
> implements OccasionPublicProducts<P> {
  failure: Error | null = null;

  constructor(readonly products: Readonly<Record<string, P>> = {}) {}

  visible(productId: string): Promise<P | null> {
    if (this.failure !== null) return Promise.reject(this.failure);
    return Promise.resolve(this.products[productId] ?? null);
  }
}
