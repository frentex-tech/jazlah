import type { NewCoupon } from './new-coupon.type';

/** Changes to a coupon; a field left undefined stays as it is. */
export type CouponChanges = Partial<NewCoupon>;
