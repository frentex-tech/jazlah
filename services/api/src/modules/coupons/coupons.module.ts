import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { AdminCouponsController } from './api/controllers/admin.controller';
import { CreateCouponUseCase } from './application/create-coupon.use-case';
import { GetCouponUsageUseCase } from './application/get-coupon-usage.use-case';
import { GetCouponUseCase } from './application/get-coupon.use-case';
import { ListCouponsUseCase } from './application/list-coupons.use-case';
import { ReadCouponStoresUseCase } from './application/read-coupon-stores.use-case';
import { RedeemCouponUseCase } from './application/redeem-coupon.use-case';
import { UpdateCouponUseCase } from './application/update-coupon.use-case';
import { ValidateCouponUseCase } from './application/validate-coupon.use-case';
import { COUPON_REPOSITORY } from './domain/ports/coupon.repository.port';
import { PrismaCouponRepository } from './infrastructure/prisma-coupon.repository';

/**
 * Coupons (CRT-API-3, FR-CRT-04, FR-ADM-09), four layers (DECISIONS.md, "The cart and
 * coupons are four-layer"): the admin routes (audited) and the engine the cart and
 * checkout use, `ValidateCouponUseCase` and `RedeemCouponUseCase` (exported). Imports no
 * module, so the cart and checkout import it without a cycle.
 */
@Module({
  imports: [AuditModule],
  controllers: [AdminCouponsController],
  providers: [
    ListCouponsUseCase,
    GetCouponUseCase,
    GetCouponUsageUseCase,
    CreateCouponUseCase,
    UpdateCouponUseCase,
    ValidateCouponUseCase,
    RedeemCouponUseCase,
    ReadCouponStoresUseCase,
    { provide: COUPON_REPOSITORY, useClass: PrismaCouponRepository },
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [
    ValidateCouponUseCase,
    RedeemCouponUseCase,
    ReadCouponStoresUseCase,
  ],
})
export class CouponsModule {}
