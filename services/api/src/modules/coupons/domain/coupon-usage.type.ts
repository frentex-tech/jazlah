import type { Money } from '@common/money/money';

/** How a coupon was used, counting only orders that are not cancelled. */
export type CouponUsage = Readonly<{
  uses: number;
  distinctCustomers: number;
  totalDiscount: Money;
}>;
