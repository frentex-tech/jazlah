import { Injectable } from '@nestjs/common';
import { CouponService } from '@modules/coupons';
import type { CartCoupon } from '../domain/cart-coupon.type';
import type { CartCouponQuery } from '../domain/cart-coupon-query.type';
import type { CartCoupons } from '../domain/ports/cart-coupons.port';

/** `CartCoupons` on the coupons module's `CouponService.validate`. */
@Injectable()
export class CouponServiceCartCoupons implements CartCoupons {
  constructor(private readonly coupons: CouponService) {}

  validate(query: CartCouponQuery, userId: string): Promise<CartCoupon> {
    return this.coupons.validate(query, userId);
  }
}
