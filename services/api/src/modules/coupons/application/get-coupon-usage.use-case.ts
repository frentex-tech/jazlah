import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CouponUsage } from '../domain/coupon-usage.type';
import {
  COUPON_REPOSITORY,
  type CouponRepository,
} from '../domain/ports/coupon.repository.port';

/** How a coupon was used (GET /v1/admin/coupons/{id}/usage): orders not cancelled, their customers, the discount; NOT_FOUND for an unknown one. */
@Injectable()
export class GetCouponUsageUseCase {
  constructor(
    @Inject(COUPON_REPOSITORY) private readonly coupons: CouponRepository,
  ) {}

  async execute(id: string): Promise<CouponUsage> {
    if ((await this.coupons.findById(id)) === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return this.coupons.usageOf(id);
  }
}
