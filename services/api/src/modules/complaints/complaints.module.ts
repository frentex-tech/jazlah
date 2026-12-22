import { Global, Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { CustomersModule } from '@modules/customers';
import { MediaModule } from '@modules/media';
import { ORDER_COMPLAINT_EVENTS, OrdersModule } from '@modules/orders';
import { SettingsModule } from '@modules/settings';
import { StaffModule } from '@modules/staff';
import { UsersModule } from '@modules/users';
import { VendorsModule } from '@modules/vendors';
import { AdminComplaintsService } from './admin-complaints.service';
import { ComplaintCountsService } from './complaint-counts.service';
import { ComplaintOrderEventsService } from './complaint-order-events.service';
import { ComplaintPhotosService } from './complaint-photos.service';
import { AdminComplaintsController } from './controllers/admin.controller';
import { CustomerComplaintsController } from './controllers/customer.controller';
import { CustomerComplaintsService } from './customer-complaints.service';

/**
 * Complaints about received orders and their resolution (CAN-API-1), behind the
 * `complaints` flag. A resolution refunds through the refunds module (`RefundOrderByChoiceUseCase`).
 * Global only to bind the orders module's `ORDER_COMPLAINT_EVENTS` (the order timeline)
 * without a circular import.
 */
@Global()
@Module({
  imports: [
    AuditModule,
    CustomersModule,
    MediaModule,
    OrdersModule,
    SettingsModule,
    StaffModule,
    UsersModule,
    VendorsModule,
  ],
  controllers: [CustomerComplaintsController, AdminComplaintsController],
  providers: [
    CustomerComplaintsService,
    AdminComplaintsService,
    ComplaintPhotosService,
    ComplaintCountsService,
    ComplaintOrderEventsService,
    {
      provide: ORDER_COMPLAINT_EVENTS,
      useExisting: ComplaintOrderEventsService,
    },
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [ORDER_COMPLAINT_EVENTS, ComplaintCountsService],
})
export class ComplaintsModule {}
