import type { NewCoupon } from './new-coupon.type';

/** A coupon as saved (table `coupons`). */
export type Coupon = NewCoupon &
  Readonly<{
    id: string;
    createdAt: Date;
    updatedAt: Date;
  }>;
