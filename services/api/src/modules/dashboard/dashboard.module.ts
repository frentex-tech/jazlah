import { Module } from '@nestjs/common';
import { OrderStatsModule } from '@modules/orders';
import { PaymentsModule } from '@modules/payments';
import { UsersModule } from '@modules/users';
import { VendorsModule } from '@modules/vendors';
import { AdminDashboardController } from './controllers/admin.controller';
import { VendorDashboardController } from './controllers/vendor.controller';
import { DashboardService } from './dashboard.service';

/**
 * The dashboard home of the admin and the vendor (issue #365): read-only, CRUD-shaped,
 * owning no table. It reads other modules only through their exports
 * (`GetOrderOverviewUseCase`, `GetOrderKpisUseCase`, `VendorDirectory`, `UsersService`,
 * payments' `PAYMENT_REPOSITORY` for the refunds until the refunds module lands).
 */
@Module({
  imports: [OrderStatsModule, VendorsModule, UsersModule, PaymentsModule],
  controllers: [AdminDashboardController, VendorDashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
