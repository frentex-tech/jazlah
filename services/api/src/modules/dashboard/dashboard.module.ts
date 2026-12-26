import { Module } from '@nestjs/common';
import { CatalogModule } from '@modules/catalog';
import { PayoutStatsModule } from '@modules/finance';
import { OrderStatsModule } from '@modules/orders';
import { UsersModule } from '@modules/users';
import { VendorsModule } from '@modules/vendors';
import { AdminDashboardController } from './controllers/admin.controller';
import { VendorDashboardController } from './controllers/vendor.controller';
import { DashboardService } from './dashboard.service';

/**
 * The dashboard home of the admin and the vendor (issue #365): read-only, CRUD-shaped,
 * owning no table. It reads other modules only through their exports
 * (`GetOrderOverviewUseCase`, `GetOrderKpisUseCase`, `VendorDirectory`, `UsersService`,
 * `ComplaintCountsService`, `CountPayoutsAwaitingApprovalUseCase`).
 */
@Module({
  // ComplaintCountsService comes from ComplaintsModule, which is global: importing it here
  // would make Nest scan its routes earlier and reorder the whole openapi.json.
  imports: [
    CatalogModule,
    OrderStatsModule,
    VendorsModule,
    UsersModule,
    PayoutStatsModule,
  ],
  controllers: [AdminDashboardController, VendorDashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
