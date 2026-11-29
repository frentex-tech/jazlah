import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';
import type { NewCoupon } from './new-coupon.type';

/**
 * The rules a DTO cannot check alone, on the coupon as it will be saved (after a
 * partial change too): a percent of at most 100 (VALIDATION_FAILED `percent` on
 * `value`), no cap on a fixed coupon (`fixedHasNoCap` on `maxDiscountHalalas`: the
 * contract says to send null) and an end after the start (`endBeforeStart` on `endsAt`).
 */
export function assertCouponTerms(coupon: NewCoupon): void {
  const errors: FieldError[] = [];
  if (coupon.type === 'percent' && coupon.value > 100) {
    errors.push({ field: 'value', constraints: ['percent'] });
  }
  if (coupon.type === 'fixed' && coupon.maxDiscount !== null) {
    errors.push({
      field: 'maxDiscountHalalas',
      constraints: ['fixedHasNoCap'],
    });
  }
  if (coupon.endsAt <= coupon.startsAt) {
    errors.push({ field: 'endsAt', constraints: ['endBeforeStart'] });
  }
  if (errors.length > 0) {
    throw new AppError(ErrorCode.VALIDATION_FAILED, { details: errors });
  }
}
