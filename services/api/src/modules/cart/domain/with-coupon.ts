import { VAT_IN_GROSS } from '@common/money/vat.constants';
import type { CartCoupon } from './cart-coupon.type';
import type { PricedCart } from './priced-cart.type';

/**
 * The priced cart with its coupon's discount: total = subtotal − discount + delivery
 * fee, the VAT worked out again on that total (round half up of 15/115). The minimum
 * order still compares the subtotal before the discount, so checkout is unchanged.
 */
export function withCoupon(cart: PricedCart, coupon: CartCoupon): PricedCart {
  const total = cart.subtotal.subtract(coupon.discount).add(cart.deliveryFee);
  return {
    ...cart,
    coupon,
    discount: coupon.discount,
    total,
    vat: total.multiplyByFraction(
      VAT_IN_GROSS.numerator,
      VAT_IN_GROSS.denominator,
    ),
  };
}
