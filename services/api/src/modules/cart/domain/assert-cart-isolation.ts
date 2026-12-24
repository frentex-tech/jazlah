import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CartOrderType } from './cart-order-type.type';

/**
 * Whether a line of kind `lineOrderType` may join a cart of kind `cartOrderType` (null:
 * an empty cart, which takes any line); throws when not, before CART_VENDOR_MISMATCH.
 *
 * ADHA_CART_ISOLATED (#131, adha contract §4.2; same details): an Adha line and a
 * non-Adha line meet. Checked first: an Adha line with a cook option is still Adha.
 *
 * COOKING_CART_ISOLATED (`details.cartOrderType`, `details.productOrderType`): a cooking
 * line (`cooked`) and a non-cooking line meet, neither being Adha (kitchens contract D-2).
 */
export function assertCartIsolation(
  cartOrderType: CartOrderType | null,
  lineOrderType: CartOrderType,
): void {
  if (cartOrderType === null) {
    return;
  }
  if ((cartOrderType === 'adha') !== (lineOrderType === 'adha')) {
    throw new AppError(ErrorCode.ADHA_CART_ISOLATED, {
      details: { cartOrderType, productOrderType: lineOrderType },
    });
  }
  if (cartOrderType === 'adha') {
    return;
  }
  if ((cartOrderType === 'cooked') !== (lineOrderType === 'cooked')) {
    throw new AppError(ErrorCode.COOKING_CART_ISOLATED, {
      details: { cartOrderType, productOrderType: lineOrderType },
    });
  }
}
