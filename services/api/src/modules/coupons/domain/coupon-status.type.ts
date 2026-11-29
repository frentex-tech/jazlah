import type { COUPON_STATUSES } from './coupon-statuses.constants';

/** A coupon's state at a moment (`couponStatusOf`). */
export type CouponStatus = (typeof COUPON_STATUSES)[number];
