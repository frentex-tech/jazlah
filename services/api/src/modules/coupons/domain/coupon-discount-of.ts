import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { CouponCart } from './coupon-cart.type';
import type { NewCoupon } from './new-coupon.type';

/**
 * What `coupon` takes off `cart` (FR-CRT-04), never the delivery fee (the cart adds it
 * after):
 *
 * - COUPON_NOT_APPLICABLE when it names stores and not the cart's, or when no line is
 *   eligible (a coupon naming categories discounts only lines of those categories);
 * - COUPON_MIN_ORDER (`details.minOrderHalalas`) when the whole subtotal before
 *   discounts is under its minimum;
 * - percent: the eligible lines' total × value / 100, rounded down to the halala, at
 *   most `maxDiscount`; fixed: `value` halalas, at most the eligible lines' total.
 */
export function couponDiscountOf(coupon: NewCoupon, cart: CouponCart): Money {
  if (
    coupon.vendorIds.length > 0 &&
    !coupon.vendorIds.includes(cart.vendorId)
  ) {
    throw new AppError(ErrorCode.COUPON_NOT_APPLICABLE);
  }
  const eligible = cart.lines.filter(
    (line) =>
      coupon.categoryIds.length === 0 ||
      (line.categoryId !== null &&
        coupon.categoryIds.includes(line.categoryId)),
  );
  if (eligible.length === 0) {
    throw new AppError(ErrorCode.COUPON_NOT_APPLICABLE);
  }
  if (coupon.minOrder !== null && cart.subtotal.isLessThan(coupon.minOrder)) {
    throw new AppError(ErrorCode.COUPON_MIN_ORDER, {
      details: { minOrderHalalas: coupon.minOrder.halalas },
    });
  }
  const base = Money.sum(eligible.map((line) => line.total));
  const discount =
    coupon.type === 'percent'
      ? base.multiplyByFractionDown(coupon.value, 100)
      : Money.of(coupon.value);
  const cap = coupon.type === 'percent' ? coupon.maxDiscount : base;
  return cap !== null && discount.isGreaterThan(cap) ? cap : discount;
}
