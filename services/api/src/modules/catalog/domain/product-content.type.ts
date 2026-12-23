import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { OptionalLocalizedText } from '@common/i18n/optional-localized-text.type';
import type { ProductCuttingInput } from './product-cutting-input.type';
import type { ProductOrderType } from './product-order-type.type';
import type { ProductPackagingOption } from './product-packaging-option.type';
import type { ProductSizeInput } from './product-size-input.type';

/**
 * Everything about a product that goes through review on a published product: what a
 * vendor writes in one edit. Availability and fulfilment are not part of it (they apply
 * at once); prices are, but an existing size, cutting style or packaging keeps its
 * live price (Product.assertKeepsLivePrices). Lists are in display order.
 */
export type ProductContent = Readonly<{
  name: LocalizedText;
  description: OptionalLocalizedText;
  categoryId: string;
  meatTypeId: string | null;
  imageMediaIds: readonly string[];
  sizes: readonly ProductSizeInput[];
  cuttings: readonly ProductCuttingInput[];
  packagings: readonly ProductPackagingOption[];
  exclusionItemIds: readonly string[];
  /** The kind of order it makes (KIT-API-1); `cooked` only on JAZLA's products (Product.assertOrderType). */
  orderType: ProductOrderType;
  /** The dish a `cooked` product is; null for every other type. */
  dishId: string | null;
}>;
