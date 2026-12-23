import type { Money } from '@common/money/money';
import type { ProductDish } from './product-dish.type';

/**
 * «اطبخها لي» (KIT-API-1, FR-KIT-02): a dish the product can be cooked as, and the extra
 * per unit (VAT included) that `priceLine` adds as the `cook` component.
 */
export type ProductCookOption = Readonly<{
  dishId: ProductDish['id'];
  name: ProductDish['name'];
  servesPeople: ProductDish['servesPeople'];
  extraPrice: Money;
}>;
