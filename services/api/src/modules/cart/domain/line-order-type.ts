import type { CartOrderType } from './cart-order-type.type';
import type { ProductOrderType } from './product-order-type.type';

/**
 * The kind of order one line makes (kitchens contract §4.2): an Adha product stays
 * `adha` even cooked; any other line with a cook dish is `cooked`; otherwise the
 * product's own type.
 */
export function lineOrderType(
  productOrderType: ProductOrderType,
  cookDishId: string | null,
): CartOrderType {
  if (productOrderType === 'adha') {
    return 'adha';
  }
  return cookDishId === null ? productOrderType : 'cooked';
}
