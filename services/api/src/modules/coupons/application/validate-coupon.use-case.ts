import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { AppliedCoupon } from '../domain/applied-coupon.type';
import { assertCouponUsable } from '../domain/assert-coupon-usable';
import { assertWithinLimits } from '../domain/assert-within-limits';
import type { CouponCart } from '../domain/coupon-cart.type';
import { couponDiscountOf } from '../domain/coupon-discount-of';
import {
  COUPON_REPOSITORY,
  type CouponRepository,
} from '../domain/ports/coupon.repository.port';

/**
 * What a code takes off a cart now (CRT-API-3, FR-CRT-04), for the cart; reads only.
 * Refusals in this order: COUPON_NOT_FOUND (unknown or switched off), COUPON_EXPIRED,
 * COUPON_NOT_APPLICABLE (not started, another store, no eligible line),
 * COUPON_MIN_ORDER, then COUPON_LIMIT_REACHED (in all or for this customer).
 */
@Injectable()
export class ValidateCouponUseCase {
  constructor(
    @Inject(COUPON_REPOSITORY) private readonly coupons: CouponRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(cart: CouponCart, userId: string): Promise<AppliedCoupon> {
    const coupon = assertCouponUsable(
      await this.coupons.findByCode(cart.code.toUpperCase()),
      this.clock.now(),
    );
    const discount = couponDiscountOf(coupon, cart);
    assertWithinLimits(coupon, await this.coupons.usesOf(coupon.id, userId));
    return { code: coupon.code, discount, termsAt: coupon.updatedAt };
  }
}
