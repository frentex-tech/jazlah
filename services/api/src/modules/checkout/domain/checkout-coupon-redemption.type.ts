import type { Money } from '@common/money/money';

/** One order's use of the cart's coupon, recorded in the placement transaction. */
export type CheckoutCouponRedemption = Readonly<{
  /** Upper case. */
  code: string;
  userId: string;
  orderId: string;
  discount: Money;
  /** The coupon's terms as priced (`termsAt` of the cart's coupon). */
  termsAt: Date;
}>;
