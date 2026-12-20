import type { Page } from '@common/pagination/page.type';
import type { CatalogMedia } from '../domain/ports/catalog-media.port';
import type { CatalogVendors } from '../domain/ports/catalog-vendors.port';
import type { ProductRatings } from '../domain/ports/product-ratings.port';
import type { ProductSummary } from '../domain/product-summary.type';
import type { ProductCard } from './product-card.type';

/** A page of summaries as cards: one read each for the cover URLs, the vendor names and the ratings. */
export async function toProductCards(
  page: Page<ProductSummary>,
  media: CatalogMedia,
  vendors: CatalogVendors,
  ratings: ProductRatings,
): Promise<Page<ProductCard>> {
  const covers = page.items.flatMap((item) =>
    item.coverMediaId === null ? [] : [item.coverMediaId],
  );
  const [urls, names, stars] = await Promise.all([
    media.publicUrls(covers),
    vendors.namesOf(page.items.map((item) => item.vendorId)),
    ratings.shownOf(page.items.map((item) => item.id)),
  ]);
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
    })),
    nextCursor: page.nextCursor,
  };
}
