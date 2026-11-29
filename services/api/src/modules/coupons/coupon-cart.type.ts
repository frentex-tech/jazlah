import type { Money } from '@common/money/money';

/** A cart as the coupon rules read it (`CouponService.validate`). */
export type CouponCart = Readonly<{
  /** The code as the customer typed it, any case. */
  code: string;
  vendorId: string;
  /** The whole subtotal before discounts: what the coupon minimum compares. */
  subtotal: Money;
  /** Each line's category (null when the catalog no longer shows it) and total. */
  lines: readonly Readonly<{ categoryId: string | null; total: Money }>[];
}>;
