import type { Money } from '@common/money/money';

/** One order using a coupon (`CouponService.redeem`), in the order's transaction. */
export type CouponRedemptionRequest = Readonly<{
  /** Upper case, as validated on the cart. */
  code: string;
  userId: string;
  orderId: string;
  /** What the coupon takes off the order. */
  discount: Money;
}>;
