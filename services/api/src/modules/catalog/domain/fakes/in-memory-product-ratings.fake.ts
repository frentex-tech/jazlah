import type { ProductRating } from '../product-rating.type';
import type { ProductRatings } from '../ports/product-ratings.port';

/** ProductRatings in memory; `shown` switches the `ratings` flag. */
export class InMemoryProductRatings implements ProductRatings {
  shown = true;
  private readonly totals = new Map<string, { count: number; stars: number }>();

  shownOf(
    productIds: readonly string[],
  ): Promise<ReadonlyMap<string, ProductRating> | null> {
    if (!this.shown) return Promise.resolve(null);
    return Promise.resolve(
      new Map(
        productIds.map((id) => {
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

  add(productIds: readonly string[], stars: number): Promise<void> {
    for (const id of new Set(productIds)) {
      const total = this.totals.get(id) ?? { count: 0, stars: 0 };
      this.totals.set(id, {
        count: total.count + 1,
        stars: total.stars + stars,
      });
    }
    return Promise.resolve();
  }
}
