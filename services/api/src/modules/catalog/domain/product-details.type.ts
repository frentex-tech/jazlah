import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { OptionalLocalizedText } from '@common/i18n/optional-localized-text.type';
import type { Money } from '@common/money/money';
import type { NamedReference } from './named-reference.type';
import type { ProductCookOption } from './product-cook-option.type';
import type { ProductCuttingOption } from './product-cutting-option.type';
import type { ProductDish } from './product-dish.type';
import type { ProductFulfilment } from './product-fulfilment.type';
import type { ProductOrderType } from './product-order-type.type';
import type { ProductPackagingOption } from './product-packaging-option.type';
import type { ProductSize } from './product-size.type';
import type { ProductStatus } from './product-status.type';

/** A product as it is live, with the names of what it refers to. */
export type ProductDetails = Readonly<{
  id: string;
  vendorId: string;
  status: ProductStatus;
  isAvailable: boolean;
  fulfilment: ProductFulfilment;
  name: LocalizedText;
  description: OptionalLocalizedText;
  category: NamedReference;
  meatType: NamedReference | null;
  imageMediaIds: readonly string[];
  sizes: readonly ProductSize[];
  cuttings: readonly ProductCuttingOption[];
  packagings: readonly ProductPackagingOption[];
  exclusions: readonly NamedReference[];
  /** The kind of order it makes (KIT-API-1). */
  orderType: ProductOrderType;
  /** The dish a `cooked` product is; null for every other type. */
  dishId: string | null;
  /** The dish of `dishId`; null when `dishId` is. */
  dish: ProductDish | null;
  /**
   * The dishes it can be cooked as, by dish name (KIT-API-1). As the public reads it
   * (`findPublic`): only active dishes some active kitchen cooks, and none while the
   * `kitchens` flag is off.
   */
  cookOptions: readonly ProductCookOption[];
  /** The lowest size price; null while there is no size. */
  minPrice: Money | null;
  /** The admin's reason; null unless rejected. */
  rejectionReason: string | null;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}>;
