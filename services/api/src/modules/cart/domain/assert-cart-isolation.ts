import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CartOrderType } from './cart-order-type.type';

/**
 * Whether a line of kind `lineOrderType` may join a cart of kind `cartOrderType` (null:
 * an empty cart, which takes any line); throws when not, before CART_VENDOR_MISMATCH.
 * The Adha case (ADHA_CART_ISOLATED) goes first, as one early branch (#131).
 *
 * COOKING_CART_ISOLATED (`details.cartOrderType`, `details.productOrderType`): a cooking
 * line (`cooked`) and a non-cooking line meet, neither being Adha (kitchens contract D-2).
 */
export function assertCartIsolation(
  cartOrderType: CartOrderType | null,
  lineOrderType: CartOrderType,
): void {
  if (
    cartOrderType === null ||
    cartOrderType === 'adha' ||
    lineOrderType === 'adha'
  ) {
    return;
  }
  if ((cartOrderType === 'cooked') !== (lineOrderType === 'cooked')) {
    throw new AppError(ErrorCode.COOKING_CART_ISOLATED, {
      details: { cartOrderType, productOrderType: lineOrderType },
    });
  }
}
