import type { Money } from '@common/money/money';
import type { ProductOrderType } from './product-order-type.type';

/**
 * The public product list's filters (FR-CAT-03), each optional. The price range applies
 * to the lowest size price, both ends included.
 */
export type PublicProductFilter = Readonly<{
  /**
   * Text the name (Arabic or English) must contain, after search normalisation of both
   * (diacritics, tatweel, alef forms, alef maqsura, teh marbuta, case).
   */
  text?: string;
  categoryId?: string;
  vendorId?: string;
  meatTypeId?: string;
  minPrice?: Money;
  maxPrice?: Money;
  /** KIT-API-1. While the `kitchens` flag is off `cooked` products are left out of every list. */
  orderType?: ProductOrderType;
  /** The `cooked` products of this dish (KIT-API-1). */
  dishId?: string;
}>;
