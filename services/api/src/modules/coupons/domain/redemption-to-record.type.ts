import type { Money } from '@common/money/money';

/** One order's use of a coupon, as saved. */
export type RedemptionToRecord = Readonly<{
  couponId: string;
  userId: string;
  orderId: string;
  discount: Money;
}>;
