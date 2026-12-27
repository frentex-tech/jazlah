import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { GetCustomerOrderSummariesUseCase } from './application/get-customer-order-summaries.use-case';
import { FilterHandedOverOrdersUseCase } from './application/filter-handed-over-orders.use-case';
import { GetHandedOverVatUseCase } from './application/get-handed-over-vat.use-case';
import { GetOrderKpisUseCase } from './application/get-order-kpis.use-case';
import { CountWaitingOrdersUseCase } from './application/count-waiting-orders.use-case';
import { GetOrderOverviewUseCase } from './application/get-order-overview.use-case';
import { GetOrderReferencesUseCase } from './application/get-order-references.use-case';
import { FindOccasionOrdersNumberedUseCase } from './application/find-occasion-orders-numbered.use-case';
import { ORDER_STATS_REPOSITORY } from './domain/ports/order-stats.repository.port';
import { PrismaOrderStatsRepository } from './infrastructure/prisma-order-stats.repository';

/**
 * The orders' aggregates for the dashboard overview (issue #365), read-only and apart
 * from OrdersModule (as PlatformVendorModule beside VendorsModule): the dashboard module
 * imports it for `GetOrderOverviewUseCase` and `GetOrderKpisUseCase`, the customers module for
 * `GetCustomerOrderSummariesUseCase`, loyalty for `GetOrderReferencesUseCase`, occasions for `FindOccasionOrdersNumberedUseCase`, finance for `GetHandedOverVatUseCase` and `FilterHandedOverOrdersUseCase`, and it needs nothing but the database.
 */
@Module({
  providers: [
    CountWaitingOrdersUseCase,
    GetOrderOverviewUseCase,
    GetOrderKpisUseCase,
    GetCustomerOrderSummariesUseCase,
    GetOrderReferencesUseCase,
    FindOccasionOrdersNumberedUseCase,
    GetHandedOverVatUseCase,
    FilterHandedOverOrdersUseCase,
    PrismaOrderStatsRepository,
    {
      provide: ORDER_STATS_REPOSITORY,
      useExisting: PrismaOrderStatsRepository,
    },
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [
    CountWaitingOrdersUseCase,
    GetOrderOverviewUseCase,
    GetOrderKpisUseCase,
    GetCustomerOrderSummariesUseCase,
    GetOrderReferencesUseCase,
    FindOccasionOrdersNumberedUseCase,
    GetHandedOverVatUseCase,
    FilterHandedOverOrdersUseCase,
  ],
})
export class OrderStatsModule {}
