import type { VendorRating } from '../vendor-rating.type';
import type { VendorRatings } from '../ports/vendor-ratings.port';

/** VendorRatings in memory; `shown` switches the `ratings` flag. */
export class InMemoryVendorRatings implements VendorRatings {
  shown = true;
  private readonly totals = new Map<string, { count: number; stars: number }>();

  shownOf(
    vendorIds: readonly string[],
  ): Promise<ReadonlyMap<string, VendorRating> | null> {
    if (!this.shown) return Promise.resolve(null);
    return Promise.resolve(
      new Map(
        vendorIds.map((id) => {
          const total = this.totals.get(id) ?? { count: 0, stars: 0 };
          return [
            id,
            {
              avg:
                total.count === 0
                  ? null
                  : Math.round((total.stars * 10) / total.count) / 10,
              count: total.count,
            },
          ];
        }),
      ),
    );
  }

  add(vendorId: string, stars: number): Promise<void> {
    const total = this.totals.get(vendorId) ?? { count: 0, stars: 0 };
    this.totals.set(vendorId, {
      count: total.count + 1,
      stars: total.stars + stars,
    });
    return Promise.resolve();
  }
}
