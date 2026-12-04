import { Global, Module, forwardRef } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { MediaModule } from '@modules/media';
import { OrdersModule } from '@modules/orders';
import { VendorsModule } from '@modules/vendors';
import { FreshnessService } from './freshness.service';
import { VendorFreshnessController } from './controllers/vendor.controller';
import { AdminFreshnessController } from './controllers/admin.controller';

/** Global service lets the existing customer detail compose proof without a module import cycle. */
@Global()
@Module({
  imports: [
    AuditModule,
    MediaModule,
    VendorsModule,
    forwardRef(() => OrdersModule),
  ],
  controllers: [VendorFreshnessController, AdminFreshnessController],
  providers: [FreshnessService, { provide: CLOCK, useClass: SystemClock }],
  exports: [FreshnessService],
})
export class FreshnessModule {}
