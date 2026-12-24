import type { PricedCart } from '@modules/cart';
import type { CheckoutCart } from '../domain/checkout-cart.type';
import { toCheckoutLine } from './to-checkout-line';

/** The priced cart as the checkout rules read it. */
export function toCheckoutCart(cart: PricedCart): CheckoutCart {
  return {
    vendorId: cart.vendorId,
    lineFulfilments: cart.lines.map((line) => line.fulfilment),
    orderTypes: cart.orderTypes,
    cookedDishes: cart.lines.flatMap(({ line }) =>
      line.choice.cookDishId === null
        ? []
        : [{ dishId: line.choice.cookDishId, quantity: line.quantity }],
    ),
    lines: cart.lines.map(toCheckoutLine),
    total: cart.total,
  };
}
