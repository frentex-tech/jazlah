import { Module } from '@nestjs/common';
import { OrderStatsModule } from '@modules/orders';
import { UsersModule } from '@modules/users';
import { VendorsModule } from '@modules/vendors';
import { AdminDashboardController } from './controllers/admin.controller';
import { VendorDashboardController } from './controllers/vendor.controller';
import { DashboardService } from './dashboard.service';

/**
 * The dashboard home of the admin and the vendor (issue #365): read-only, CRUD-shaped,
 * owning no table. It reads other modules only through their exports
 * (`GetOrderOverviewUseCase`, `GetOrderKpisUseCase`, `VendorDirectory`, `UsersService`).
 */
@Module({
  imports: [OrderStatsModule, VendorsModule, UsersModule],
  controllers: [AdminDashboardController, VendorDashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
