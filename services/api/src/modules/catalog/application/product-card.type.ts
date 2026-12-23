import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { ProductRating } from '../domain/product-rating.type';
import type { ProductSummary } from '../domain/product-summary.type';
import type { CookReadiness } from './cook-readiness.type';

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
  /**
   * When it can arrive cooked (KIT-API-1): public cards of a `cooked` product or one
   * with an offered cook option only; null otherwise and in the staff lists.
   */
  cookReadiness: CookReadiness | null;
}>;
