import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { Money } from '@common/money/money';
import type { ProductDish } from './product-dish.type';
import type { ProductOrderType } from './product-order-type.type';
import type { ProductStatus } from './product-status.type';

/** A product in a list: enough for a card. */
export type ProductSummary = Readonly<{
  id: string;
  vendorId: string;
  categoryId: string;
  meatTypeId: string | null;
  status: ProductStatus;
  isAvailable: boolean;
  name: LocalizedText;
  /** The lowest size price; null while there is no size. */
  minPrice: Money | null;
  /** The approximate weight of the cheapest size; null while there is no size. */
  minPriceWeightGrams: number | null;
  /** The cheapest cutting style's extra; null when the product offers none. */
  cheapestCuttingExtra: Money | null;
  /** The first image; null while there is none. */
  coverMediaId: string | null;
  /** The kind of order it makes (KIT-API-1). */
  orderType: ProductOrderType;
  /** The dish a `cooked` product is; null for every other type. */
  dishId: string | null;
  /** The dish of `dishId`; null when `dishId` is. */
  dish: ProductDish | null;
  /**
   * The dishes of its cook options. In the public list only those offered (active, some
   * active kitchen cooks them, the `kitchens` flag on); in the staff lists every one.
   */
  cookOptionDishIds: readonly string[];
  createdAt: Date;
}>;
