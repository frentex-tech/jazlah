import { Injectable } from '@nestjs/common';
import { CouponService } from '@modules/coupons';
import type { CheckoutCouponRedemption } from '../domain/checkout-coupon-redemption.type';
import type { CheckoutCoupons } from '../domain/ports/checkout-coupons.port';

/** `CheckoutCoupons` on the coupons module's `CouponService.redeem`. */
@Injectable()
export class CouponServiceCheckoutCoupons implements CheckoutCoupons {
  constructor(private readonly coupons: CouponService) {}

  redeem(redemption: CheckoutCouponRedemption): Promise<void> {
    return this.coupons.redeem(redemption);
  }
}
