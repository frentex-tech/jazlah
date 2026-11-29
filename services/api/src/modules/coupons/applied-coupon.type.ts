import type { Money } from '@common/money/money';

/** A coupon that applies to a cart: its code (upper case) and what it takes off now. */
export type AppliedCoupon = Readonly<{
  code: string;
  discount: Money;
}>;
