import { forwardRef, Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { SettingsModule } from '@modules/settings';
import { OrdersModule } from '@modules/orders';
import { VendorsModule } from '@modules/vendors';
import { AdhaSlotBookingsService } from './adha-slot-bookings.service';
import { CapacityService } from './capacity.service';
import { AdminSchedulingController } from './controllers/admin.controller';
import { VendorScheduleController } from './controllers/vendor.controller';
import { SchedulingService } from './scheduling.service';
import { VendorCapacityService } from './vendor-capacity.service';
import { VendorScheduleService } from './vendor-schedule.service';

/**
 * The scheduling engine and vendor capacity (SCH-API-2): which days a cart can be
 * fulfilled on (`SchedulingService`) and taking a place on a day (`CapacityService`).
 * The days route is the checkout module's (it reads the cart). The admin capacity
 * routes set each vendor's limits (`VendorCapacityService`, not exported); the vendor
 * routes set the store's own working days (`VendorScheduleService`, not exported).
 */
@Module({
  imports: [
    AuditModule,
    SettingsModule,
    VendorsModule,
    forwardRef(() => OrdersModule),
  ],
  controllers: [AdminSchedulingController, VendorScheduleController],
  providers: [
    SchedulingService,
    CapacityService,
    VendorCapacityService,
    VendorScheduleService,
    AdhaSlotBookingsService,
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [SchedulingService, CapacityService, AdhaSlotBookingsService],
})
export class SchedulingModule {}
