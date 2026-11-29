import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Coupon } from './coupon.type';
import { couponStatusOf } from './coupon-status-of';

/**
 * The coupon, when it can be used at `now`: COUPON_NOT_FOUND for none or one switched
 * off, COUPON_EXPIRED on or after its end, COUPON_NOT_APPLICABLE before its start
 * (contract A13: a coupon not started yet is not applicable, not unknown).
 */
export function assertCouponUsable(coupon: Coupon | null, now: Date): Coupon {
  const status = coupon === null ? 'inactive' : couponStatusOf(coupon, now);
  if (coupon === null || status === 'inactive') {
    throw new AppError(ErrorCode.COUPON_NOT_FOUND);
  }
  if (status === 'expired') {
    throw new AppError(ErrorCode.COUPON_EXPIRED);
  }
  if (status === 'scheduled') {
    throw new AppError(ErrorCode.COUPON_NOT_APPLICABLE);
  }
  return coupon;
}
