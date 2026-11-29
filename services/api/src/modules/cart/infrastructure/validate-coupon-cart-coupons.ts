import { Injectable } from '@nestjs/common';
import { ValidateCouponUseCase } from '@modules/coupons';
import type { CartCoupon } from '../domain/cart-coupon.type';
import type { CartCouponQuery } from '../domain/cart-coupon-query.type';
import type { CartCoupons } from '../domain/ports/cart-coupons.port';

/** `CartCoupons` on the coupons module's `ValidateCouponUseCase`. */
@Injectable()
export class ValidateCouponCartCoupons implements CartCoupons {
  constructor(private readonly validateCoupon: ValidateCouponUseCase) {}

  validate(query: CartCouponQuery, userId: string): Promise<CartCoupon> {
    return this.validateCoupon.execute(query, userId);
  }
}
