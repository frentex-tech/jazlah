import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { CouponsModule } from '@modules/coupons';
import { DeliveryModule } from '@modules/delivery';
import { OrderStatsModule, OrdersModule } from '@modules/orders';
import { SettingsModule } from '@modules/settings';
import { StaffModule } from '@modules/staff';
import { VendorsModule } from '@modules/vendors';
import { AdminFinanceController } from './api/controllers/admin.controller';
import { VendorFinanceController } from './api/controllers/vendor.controller';
import { AccrueOrderSaleUseCase } from './application/accrue-order-sale.use-case';
import { AccrueVisitEarningUseCase } from './application/accrue-visit-earning.use-case';
import { GetCodReportUseCase } from './application/get-cod-report.use-case';
import { GetFinanceSettingsUseCase } from './application/get-finance-settings.use-case';
import { GetFinanceSummaryUseCase } from './application/get-finance-summary.use-case';
import { GetSalesReportUseCase } from './application/get-sales-report.use-case';
import { GetVatReportUseCase } from './application/get-vat-report.use-case';
import { GetVendorEarningsUseCase } from './application/get-vendor-earnings.use-case';
import { ListLedgerEntriesUseCase } from './application/list-ledger-entries.use-case';
import { ListPayoutsUseCase } from './application/list-payouts.use-case';
import { ListVendorBalancesUseCase } from './application/list-vendor-balances.use-case';
import { CapUnpaidPayoutsUseCase } from './application/cap-unpaid-payouts.use-case';
import { MarkPayoutPaidUseCase } from './application/mark-payout-paid.use-case';
import { ProcessFinanceFeedUseCase } from './application/process-finance-feed.use-case';
import { ReadLedgerEntriesUseCase } from './application/read-ledger-entries.use-case';
import { ReadPayoutsUseCase } from './application/read-payouts.use-case';
import { RecordLedgerEntryUseCase } from './application/record-ledger-entry.use-case';
import { ReverseOrderRefundUseCase } from './application/reverse-order-refund.use-case';
import { SchedulePayoutsUseCase } from './application/schedule-payouts.use-case';
import { UpdateFinanceSettingsUseCase } from './application/update-finance-settings.use-case';
import { FINANCE_FEED } from './domain/ports/finance-feed.port';
import { FINANCE_REPORTS } from './domain/ports/finance-reports.port';
import { FINANCE_SETTINGS } from './domain/ports/finance-settings.repository.port';
import { FINANCE_STAFF } from './domain/ports/finance-staff.port';
import { FINANCE_VENDORS } from './domain/ports/finance-vendors.port';
import { ORDER_SALES } from './domain/ports/order-sales.port';
import { VENDOR_LEDGER } from './domain/ports/vendor-ledger.repository.port';
import { VENDOR_PAYOUTS } from './domain/ports/vendor-payouts.repository.port';
import { FinanceMaintenanceProcessor } from './finance-maintenance.processor';
import { FinanceScheduler } from './finance.scheduler';
import { OrdersDeliveryFinanceReports } from './infrastructure/orders-delivery-finance-reports';
import { OrdersOrderSales } from './infrastructure/orders-order-sales';
import { OutboxFinanceFeed } from './infrastructure/outbox-finance-feed';
import { PrismaFinanceSettingsRepository } from './infrastructure/prisma-finance-settings.repository';
import { PrismaVendorLedgerRepository } from './infrastructure/prisma-vendor-ledger.repository';
import { PrismaVendorPayoutsRepository } from './infrastructure/prisma-vendor-payouts.repository';
import { StaffFinanceStaff } from './infrastructure/staff-finance-staff';
import { VendorsFinanceVendors } from './infrastructure/vendors-finance-vendors';

/**
 * Finance (FIN-API-1, FIN-API-2, four layers, flag `finance`): what each store earns from
 * its orders, as an insert-only ledger with a locked per-store balance, its weekly payouts
 * and the finance reports. Sales and refunds arrive through the outbox (orders, refunds)
 * and are recorded every 30 seconds, payouts scheduled every hour, whatever the flag; the
 * flag hides the routes. Exports the unpaged reads for CSV exports and the count of payouts awaiting approval
 * (the admin dashboard).
 */
@Module({
  imports: [
    AuditModule,
    CouponsModule,
    DeliveryModule,
    OrdersModule,
    OrderStatsModule,
    SettingsModule,
    StaffModule,
    VendorsModule,
    QueueRegistrationModule.register({ name: QUEUE_NAMES.financeMaintenance }),
  ],
  controllers: [AdminFinanceController, VendorFinanceController],
  providers: [
    RecordLedgerEntryUseCase,
    AccrueOrderSaleUseCase,
    AccrueVisitEarningUseCase,
    ReverseOrderRefundUseCase,
    ProcessFinanceFeedUseCase,
    GetFinanceSummaryUseCase,
    ListVendorBalancesUseCase,
    ListLedgerEntriesUseCase,
    ReadLedgerEntriesUseCase,
    GetVendorEarningsUseCase,
    GetFinanceSettingsUseCase,
    UpdateFinanceSettingsUseCase,
    CapUnpaidPayoutsUseCase,
    SchedulePayoutsUseCase,
    ListPayoutsUseCase,
    ReadPayoutsUseCase,
    MarkPayoutPaidUseCase,
    GetSalesReportUseCase,
    GetVatReportUseCase,
    GetCodReportUseCase,
    { provide: VENDOR_LEDGER, useClass: PrismaVendorLedgerRepository },
    { provide: FINANCE_SETTINGS, useClass: PrismaFinanceSettingsRepository },
    { provide: FINANCE_FEED, useClass: OutboxFinanceFeed },
    { provide: ORDER_SALES, useClass: OrdersOrderSales },
    { provide: FINANCE_VENDORS, useClass: VendorsFinanceVendors },
    { provide: VENDOR_PAYOUTS, useClass: PrismaVendorPayoutsRepository },
    { provide: FINANCE_REPORTS, useClass: OrdersDeliveryFinanceReports },
    { provide: FINANCE_STAFF, useClass: StaffFinanceStaff },
    { provide: CLOCK, useClass: SystemClock },
    ...provideWorkers(FinanceMaintenanceProcessor, FinanceScheduler),
  ],
  exports: [
    ReadLedgerEntriesUseCase,
    ReadPayoutsUseCase,
    GetSalesReportUseCase,
    GetVatReportUseCase,
  ],
})
export class FinanceModule {}
