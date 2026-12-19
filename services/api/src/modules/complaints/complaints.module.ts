import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { CustomersModule } from '@modules/customers';
import { MediaModule } from '@modules/media';
import { OrdersModule } from '@modules/orders';
import { SettingsModule } from '@modules/settings';
import { StaffModule } from '@modules/staff';
import { UsersModule } from '@modules/users';
import { VendorsModule } from '@modules/vendors';
import { AdminComplaintsService } from './admin-complaints.service';
import { ComplaintPhotosService } from './complaint-photos.service';
import { AdminComplaintsController } from './controllers/admin.controller';
import { CustomerComplaintsController } from './controllers/customer.controller';
import { CustomerComplaintsService } from './customer-complaints.service';

/**
 * Complaints about received orders and their resolution (CAN-API-1), behind the
 * `complaints` flag. A resolution refunds through the refunds module (`RefundOrderByChoiceUseCase`).
 */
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
    { provide: CLOCK, useClass: SystemClock },
  ],
})
export class ComplaintsModule {}
