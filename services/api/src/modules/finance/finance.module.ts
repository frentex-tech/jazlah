import { Module } from '@nestjs/common';
import { SettingsModule } from '@modules/settings';
import { AdminFinanceController } from './api/controllers/admin.controller';
import { VendorFinanceController } from './api/controllers/vendor.controller';

/**
 * Finance (FIN-API-1, FIN-API-2, four layers, flag `finance`): what each store earns
 * from its orders, as an insert-only ledger, the weekly payouts and the finance reports.
 */
@Module({
  imports: [SettingsModule],
  controllers: [AdminFinanceController, VendorFinanceController],
})
export class FinanceModule {}
