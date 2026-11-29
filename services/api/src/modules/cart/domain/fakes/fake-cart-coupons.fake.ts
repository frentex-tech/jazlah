import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CartCoupon } from '../cart-coupon.type';
import type { CartCouponQuery } from '../cart-coupon-query.type';
import type { CartCoupons } from '../ports/cart-coupons.port';

/**
 * CartCoupons in memory: a code a test sets takes off its percent of the subtotal
 * (rounded down) or answers its refusal; any other code is COUPON_NOT_FOUND. `asked`
 * keeps every query.
 */
export class FakeCartCoupons implements CartCoupons {
  readonly codes = new Map<string, number | ErrorCode>();
  readonly asked: CartCouponQuery[] = [];

  validate(query: CartCouponQuery): Promise<CartCoupon> {
    this.asked.push(query);
    const rule = this.codes.get(query.code) ?? ErrorCode.COUPON_NOT_FOUND;
    if (typeof rule !== 'number') {
      return Promise.reject(new AppError(rule));
    }
    return Promise.resolve({
      code: query.code,
      discount: query.subtotal.multiplyByFractionDown(rule, 100),
      termsAt: new Date(0),
    });
  }
}
