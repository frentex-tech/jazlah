import type { CheckoutCouponRedemption } from '../checkout-coupon-redemption.type';

export const CHECKOUT_COUPONS = Symbol('CHECKOUT_COUPONS');

/** The coupon engine as placing an order needs it. */
export interface CheckoutCoupons {
  /**
   * Records the order's use under the coupon's row lock, checking it again there:
   * COUPON_NOT_FOUND, COUPON_EXPIRED, COUPON_LIMIT_REACHED (rolling the order back).
   * Call inside the placement transaction.
   */
  redeem(redemption: CheckoutCouponRedemption): Promise<void>;
}
