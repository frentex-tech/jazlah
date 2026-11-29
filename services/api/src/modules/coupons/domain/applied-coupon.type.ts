import type { Money } from '@common/money/money';

/** A coupon that applies to a cart: its code (upper case) and what it takes off now. */
export type AppliedCoupon = Readonly<{
  code: string;
  discount: Money;
  /** When the coupon's terms were last changed, as priced: redeeming refuses a coupon changed since. */
  termsAt: Date;
}>;
