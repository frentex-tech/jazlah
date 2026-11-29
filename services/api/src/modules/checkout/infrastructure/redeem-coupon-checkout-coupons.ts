import { Injectable } from '@nestjs/common';
import { RedeemCouponUseCase } from '@modules/coupons';
import type { CheckoutCouponRedemption } from '../domain/checkout-coupon-redemption.type';
import type { CheckoutCoupons } from '../domain/ports/checkout-coupons.port';

/** `CheckoutCoupons` on the coupons module's `RedeemCouponUseCase`. */
@Injectable()
export class RedeemCouponCheckoutCoupons implements CheckoutCoupons {
  constructor(private readonly redeemCoupon: RedeemCouponUseCase) {}

  redeem(redemption: CheckoutCouponRedemption): Promise<void> {
    return this.redeemCoupon.execute(redemption);
  }
}
