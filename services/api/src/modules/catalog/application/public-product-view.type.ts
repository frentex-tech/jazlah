import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { CuttingPackagingIncompatibility } from '../domain/cutting-packaging-incompatibility.type';
import type { ProductDetails } from '../domain/product-details.type';
import type { ProductRating } from '../domain/product-rating.type';
import type { CookReadiness } from './cook-readiness.type';

/** A product as the public reads it: live, its image URLs and its vendor's name. */
export type PublicProductView = Readonly<{
  product: ProductDetails;
  imageUrls: ReadonlyMap<string, string>;
  /** Null only if the vendor could not be found. */
  vendorName: LocalizedText | null;
  /** Null while the `ratings` flag is off. */
  rating: ProductRating | null;
  /** The loyalty points its cheapest order earns (LOY-API-1, `cheapestOrderPrice`); null while the `loyalty` flag is off. */
  pointsToEarn: number | null;
  /** The global rules among the cutting styles and packagings this product offers. */
  /**
   * When it can arrive cooked (KIT-API-1): a `cooked` product or one with an offered
   * cook option only; null otherwise.
   */
  cookReadiness: CookReadiness | null;
  incompatiblePairs: readonly Pick<
    CuttingPackagingIncompatibility,
    'cuttingStyleId' | 'packaging'
  >[];
}>;
