import type { AdminCoupon } from '../domain/admin-coupon.type';
import type { Coupon } from '../domain/coupon.type';
import { couponStatusOf } from '../domain/coupon-status-of';
import type { CouponRepository } from '../domain/ports/coupon.repository.port';

/** Coupons as admins see them: each with its state at `now` and its uses so far. */
export async function withUsage(
  coupons: CouponRepository,
  list: readonly Coupon[],
  now: Date,
): Promise<AdminCoupon[]> {
  const counts = await coupons.usageCounts(list.map((coupon) => coupon.id));
  return list.map((coupon) => ({
    coupon,
    status: couponStatusOf(coupon, now),
    usageCount: counts.get(coupon.id) ?? 0,
  }));
}
