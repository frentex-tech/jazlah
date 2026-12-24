import type { Page } from '@common/pagination/page.type';
import type { CatalogMedia } from '../domain/ports/catalog-media.port';
import type { CatalogVendors } from '../domain/ports/catalog-vendors.port';
import type { ProductPoints } from '../domain/ports/product-points.port';
import type { ProductRatings } from '../domain/ports/product-ratings.port';
import type { ProductSummary } from '../domain/product-summary.type';
import { cheapestOrderPrice } from '../domain/cheapest-order-price';
import type { ProductCard } from './product-card.type';

/** A page of summaries as cards: one read each for the cover URLs, the vendor names, the ratings and the points their cheapest orders earn. */
export async function toProductCards(
  page: Page<ProductSummary>,
  media: CatalogMedia,
  vendors: CatalogVendors,
  ratings: ProductRatings,
  /** Null for the staff lists, which show no points. */
  points: ProductPoints | null,
): Promise<Page<ProductCard>> {
  const priced = page.items.flatMap((item) => {
    const price = cheapestOrderPrice(
      item.minPrice,
      item.cheapestCuttingExtra === null ? [] : [item.cheapestCuttingExtra],
    );
    return price === null ? [] : [{ id: item.id, price }];
  });
  const covers = page.items.flatMap((item) =>
    item.coverMediaId === null ? [] : [item.coverMediaId],
  );
  const [urls, names, stars, earned] = await Promise.all([
    media.publicUrls(covers),
    vendors.namesOf(page.items.map((item) => item.vendorId)),
    ratings.shownOf(page.items.map((item) => item.id)),
    points?.execute(priced.map((item) => item.price)) ?? null,
  ]);
  const pointsOf = new Map(
    earned === null ? [] : priced.map((item, i) => [item.id, earned[i]]),
  );
  return {
    items: page.items.map((summary) => ({
      summary,
      coverUrl:
        summary.coverMediaId === null
          ? null
          : (urls.get(summary.coverMediaId) ?? null),
      vendorName: names.get(summary.vendorId) ?? null,
      rating:
        stars === null
          ? null
          : (stars.get(summary.id) ?? { avg: null, count: 0 }),
      pointsToEarn: pointsOf.get(summary.id) ?? null,
      cookReadiness: null,
    })),
    nextCursor: page.nextCursor,
  };
}
