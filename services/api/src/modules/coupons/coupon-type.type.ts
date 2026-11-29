import type { COUPON_TYPES } from './coupon-types.constants';

/** `percent` or `fixed`. */
export type CouponType = (typeof COUPON_TYPES)[number];
