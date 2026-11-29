import type { CouponStatus } from './coupon-status.type';
import type { NewCoupon } from './new-coupon.type';

/**
 * A coupon's state at `now`, in this order: switched off (`inactive`), before its start
 * (`scheduled`), on or after its end (`expired`), else `active`.
 */
export function couponStatusOf(
  coupon: Pick<NewCoupon, 'isActive' | 'startsAt' | 'endsAt'>,
  now: Date,
): CouponStatus {
  if (!coupon.isActive) {
    return 'inactive';
  }
  if (now < coupon.startsAt) {
    return 'scheduled';
  }
  return now >= coupon.endsAt ? 'expired' : 'active';
}
