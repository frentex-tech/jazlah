import type { CartCoupon } from '../cart-coupon.type';
import type { CartCouponQuery } from '../cart-coupon-query.type';

export const CART_COUPONS = Symbol('CART_COUPONS');

/** The coupon engine as the cart needs it. */
export interface CartCoupons {
  /** What the code takes off the cart now; rejects with a coupon refusal (`COUPON_REFUSAL_CODES`) otherwise. Reads only. */
  validate(query: CartCouponQuery, userId: string): Promise<CartCoupon>;
}
