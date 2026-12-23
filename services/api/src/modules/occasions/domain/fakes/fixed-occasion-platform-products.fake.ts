import type { OccasionPlatformProducts } from '../ports/occasion-platform-products.port';

/** OccasionPlatformProducts from a fixed set of platform products (unit tests only). */
export class FixedOccasionPlatformProducts implements OccasionPlatformProducts {
  constructor(public platformProductIds: ReadonlySet<string> = new Set()) {}

  allPlatformProducts(productIds: readonly string[]): Promise<boolean> {
    return Promise.resolve(
      productIds.every((id) => this.platformProductIds.has(id)),
    );
  }
}
