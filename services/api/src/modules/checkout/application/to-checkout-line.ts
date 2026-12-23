import type { PricedCartLine } from '@modules/cart';
import type { CheckoutCartLine } from '../domain/checkout-cart-line.type';

/** A priced cart line as checkout's scheduling reads it (#131). */
export function toCheckoutLine(line: PricedCartLine): CheckoutCartLine {
  return {
    id: line.id,
    orderType: line.orderType,
    cuttingStyleId: line.line.choice.cuttingStyleId,
    cookDishId: line.line.choice.cookDishId,
    quantity: line.line.quantity,
  };
}
