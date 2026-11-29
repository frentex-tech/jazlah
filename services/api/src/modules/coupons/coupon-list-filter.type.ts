import type { CouponStatus } from './coupon-status.type';

/** The admin list's filters; undefined: not filtered. */
export type CouponListFilter = Readonly<{
  status?: CouponStatus;
  /** Part of the code, any case. */
  q?: string;
}>;
