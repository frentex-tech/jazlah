import type { Coupon } from './coupon.type';
import type { CouponStatus } from './coupon-status.type';

/** A coupon as admins see it: with its state now and the orders that used it (not cancelled). */
export type AdminCoupon = Readonly<{
  coupon: Coupon;
  status: CouponStatus;
  usageCount: number;
}>;
