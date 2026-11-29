import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CouponUses } from './coupon-uses.type';
import type { NewCoupon } from './new-coupon.type';

/** COUPON_LIMIT_REACHED when the orders that used it reach its limit in all or this customer's. */
export function assertWithinLimits(
  coupon: Pick<NewCoupon, 'usageLimit' | 'perUserLimit'>,
  uses: CouponUses,
): void {
  if (
    (coupon.usageLimit !== null && uses.total >= coupon.usageLimit) ||
    (coupon.perUserLimit !== null && uses.byUser >= coupon.perUserLimit)
  ) {
    throw new AppError(ErrorCode.COUPON_LIMIT_REACHED);
  }
}
