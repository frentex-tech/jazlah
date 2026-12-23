import type { Cart } from './cart.entity';
import type { CartOrderType } from './cart-order-type.type';
import { lineOrderType } from './line-order-type';

/**
 * The kinds of order a cart holds, which decide its cut-offs and capacity: each line's
 * `lineOrderType`, each once, in the order of the lines (kitchens contract §4.2).
 * Cooking isolation (`Cart.add`) keeps a cart to one kind.
 */
export function orderTypesOf(cart: Pick<Cart, 'lines'>): CartOrderType[] {
  return [
    ...new Set(
      cart.lines.map((line) =>
        lineOrderType(line.display.productOrderType, line.choice.cookDishId),
      ),
    ),
  ];
}
