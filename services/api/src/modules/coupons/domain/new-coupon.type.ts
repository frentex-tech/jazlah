import type { Money } from '@common/money/money';
import type { CouponType } from './coupon-type.type';

/** What an admin sets on a coupon: its code (upper case), discount, conditions and period. */
export type NewCoupon = Readonly<{
  code: string;
  type: CouponType;
  /** percent: 1 to 100; fixed: halalas. */
  value: number;
  /** Null: no cap (read for percent only). */
  maxDiscount: Money | null;
  /** Null: no minimum subtotal. */
  minOrder: Money | null;
  /** Empty: every store. */
  vendorIds: readonly string[];
  /** Empty: every line. */
  categoryIds: readonly string[];
  startsAt: Date;
  endsAt: Date;
  /** Null: no limit in all. */
  usageLimit: number | null;
  /** Null: no limit per customer. */
  perUserLimit: number | null;
  isActive: boolean;
}>;
