import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { AdminCoupon } from '../domain/admin-coupon.type';
import {
  COUPON_REPOSITORY,
  type CouponRepository,
} from '../domain/ports/coupon.repository.port';
import { withUsage } from './with-usage';

/** One coupon for admins (GET /v1/admin/coupons/{id}), with its state and uses; NOT_FOUND for an unknown one. */
@Injectable()
export class GetCouponUseCase {
  constructor(
    @Inject(COUPON_REPOSITORY) private readonly coupons: CouponRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(id: string): Promise<AdminCoupon> {
    const coupon = await this.coupons.findById(id);
    if (coupon === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    const [admin] = await withUsage(this.coupons, [coupon], this.clock.now());
    if (admin === undefined) {
      throw new Error('withUsage returned no coupon');
    }
    return admin;
  }
}
