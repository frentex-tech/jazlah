import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { AdminCouponsController } from './controllers/admin.controller';
import { CouponService } from './coupon.service';
import { CouponsService } from './coupons.service';

/**
 * Coupons (CRT-API-3, FR-CRT-04, FR-ADM-09): CRUD-shaped, one service per
 * sub-resource: the admins' coupons (CouponsService, audited) and the engine the cart
 * and checkout ask (CouponService, exported: `validate` and `redeem`). Imports no
 * module, so the cart and checkout import it without a cycle.
 */
@Module({
  imports: [AuditModule],
  controllers: [AdminCouponsController],
  providers: [
    CouponsService,
    CouponService,
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [CouponService],
})
export class CouponsModule {}
