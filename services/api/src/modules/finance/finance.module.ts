import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { CouponsModule } from '@modules/coupons';
import { OrdersModule } from '@modules/orders';
import { SettingsModule } from '@modules/settings';
import { VendorsModule } from '@modules/vendors';
import { AdminFinanceController } from './api/controllers/admin.controller';
import { VendorFinanceController } from './api/controllers/vendor.controller';
import { AccrueOrderSaleUseCase } from './application/accrue-order-sale.use-case';
import { GetFinanceSettingsUseCase } from './application/get-finance-settings.use-case';
import { GetFinanceSummaryUseCase } from './application/get-finance-summary.use-case';
import { GetVendorEarningsUseCase } from './application/get-vendor-earnings.use-case';
import { ListLedgerEntriesUseCase } from './application/list-ledger-entries.use-case';
import { ListVendorBalancesUseCase } from './application/list-vendor-balances.use-case';
import { ProcessFinanceFeedUseCase } from './application/process-finance-feed.use-case';
import { ReadLedgerEntriesUseCase } from './application/read-ledger-entries.use-case';
import { RecordLedgerEntryUseCase } from './application/record-ledger-entry.use-case';
import { ReverseOrderRefundUseCase } from './application/reverse-order-refund.use-case';
import { UpdateFinanceSettingsUseCase } from './application/update-finance-settings.use-case';
import { FINANCE_FEED } from './domain/ports/finance-feed.port';
import { FINANCE_SETTINGS } from './domain/ports/finance-settings.repository.port';
import { FINANCE_VENDORS } from './domain/ports/finance-vendors.port';
import { ORDER_SALES } from './domain/ports/order-sales.port';
import { VENDOR_LEDGER } from './domain/ports/vendor-ledger.repository.port';
import { FinanceMaintenanceProcessor } from './finance-maintenance.processor';
import { FinanceScheduler } from './finance.scheduler';
import { OrdersOrderSales } from './infrastructure/orders-order-sales';
import { OutboxFinanceFeed } from './infrastructure/outbox-finance-feed';
import { PrismaFinanceSettingsRepository } from './infrastructure/prisma-finance-settings.repository';
import { PrismaVendorLedgerRepository } from './infrastructure/prisma-vendor-ledger.repository';
import { VendorsFinanceVendors } from './infrastructure/vendors-finance-vendors';

/**
 * Finance (FIN-API-1, four layers, flag `finance`): what each store earns from its
 * orders, as an insert-only ledger with a locked per-store balance. Sales and refunds
 * arrive through the outbox (orders, refunds) and are recorded every 30 seconds whatever
 * the flag; the flag hides the routes. Exports the unpaged ledger read for CSV exports.
 */
@Module({
  imports: [
    AuditModule,
    CouponsModule,
    OrdersModule,
    SettingsModule,
    VendorsModule,
    QueueRegistrationModule.register({ name: QUEUE_NAMES.financeMaintenance }),
  ],
  controllers: [AdminFinanceController, VendorFinanceController],
  providers: [
    RecordLedgerEntryUseCase,
    AccrueOrderSaleUseCase,
    ReverseOrderRefundUseCase,
    ProcessFinanceFeedUseCase,
    GetFinanceSummaryUseCase,
    ListVendorBalancesUseCase,
    ListLedgerEntriesUseCase,
    ReadLedgerEntriesUseCase,
    GetVendorEarningsUseCase,
    GetFinanceSettingsUseCase,
    UpdateFinanceSettingsUseCase,
    { provide: VENDOR_LEDGER, useClass: PrismaVendorLedgerRepository },
    { provide: FINANCE_SETTINGS, useClass: PrismaFinanceSettingsRepository },
    { provide: FINANCE_FEED, useClass: OutboxFinanceFeed },
    { provide: ORDER_SALES, useClass: OrdersOrderSales },
    { provide: FINANCE_VENDORS, useClass: VendorsFinanceVendors },
    { provide: CLOCK, useClass: SystemClock },
    ...provideWorkers(FinanceMaintenanceProcessor, FinanceScheduler),
  ],
  exports: [ReadLedgerEntriesUseCase],
})
export class FinanceModule {}
