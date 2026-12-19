import { Inject, Injectable } from '@nestjs/common';
import {
  COUPON_REPOSITORY,
  type CouponRepository,
} from '../domain/ports/coupon.repository.port';

/**
 * The stores a coupon is limited to, by its code (exported for finance: a coupon limited
 * to stores is theirs to fund). Empty for every store; null for an unknown code.
 */
@Injectable()
export class ReadCouponStoresUseCase {
  constructor(
    @Inject(COUPON_REPOSITORY)
    private readonly coupons: Pick<CouponRepository, 'findByCode'>,
  ) {}

  async execute(code: string): Promise<readonly string[] | null> {
    return (await this.coupons.findByCode(code))?.vendorIds ?? null;
  }
}
