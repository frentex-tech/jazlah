import type { Money } from '@common/money/money';

/** What the coupon engine needs of a cart to price a code (`CartCoupons.validate`). */
export type CartCouponQuery = Readonly<{
  /** Upper case. */
  code: string;
  vendorId: string;
  /** The whole subtotal before discounts. */
  subtotal: Money;
  /** Each line's category (null when the catalog no longer shows it) and total. */
  lines: readonly Readonly<{ categoryId: string | null; total: Money }>[];
}>;
