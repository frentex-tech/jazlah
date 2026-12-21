import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { ProductRating } from '../domain/product-rating.type';
import type { ProductSummary } from '../domain/product-summary.type';

/** A product in a list, with its cover image's URL and its vendor's name. */
export type ProductCard = Readonly<{
  summary: ProductSummary;
  /** Null while the product has no image. */
  coverUrl: string | null;
  /** Null only if the vendor could not be found. */
  vendorName: LocalizedText | null;
  /** Null while the `ratings` flag is off. */
  rating: ProductRating | null;
  /** The loyalty points its cheapest order earns (LOY-API-1, `cheapestOrderPrice`); null while the `loyalty` flag is off. */
  pointsToEarn: number | null;
}>;
