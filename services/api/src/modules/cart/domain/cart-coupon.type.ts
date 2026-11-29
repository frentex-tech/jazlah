import type { Money } from '@common/money/money';

/** The coupon applied to a priced cart: its code (upper case) and what it takes off now. */
export type CartCoupon = Readonly<{
  code: string;
  discount: Money;
}>;
