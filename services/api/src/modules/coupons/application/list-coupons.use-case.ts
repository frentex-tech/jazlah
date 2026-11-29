import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { AdminCoupon } from '../domain/admin-coupon.type';
import type { CouponListFilter } from '../domain/coupon-list-filter.type';
import {
  COUPON_REPOSITORY,
  type CouponRepository,
} from '../domain/ports/coupon.repository.port';
import { withUsage } from './with-usage';

/** One page of coupons for admins (GET /v1/admin/coupons), newest first, by state at this moment and part of the code. */
@Injectable()
export class ListCouponsUseCase {
  constructor(
    @Inject(COUPON_REPOSITORY) private readonly coupons: CouponRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    filter: CouponListFilter,
    page: PageRequest,
  ): Promise<Page<AdminCoupon>> {
    const now = this.clock.now();
    const found = await this.coupons.list(filter, now, page);
    return {
      items: await withUsage(this.coupons, found.items, now),
      nextCursor: found.nextCursor,
    };
  }
}
