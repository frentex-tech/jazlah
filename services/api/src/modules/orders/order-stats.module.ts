import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { GetOrderOverviewUseCase } from './application/get-order-overview.use-case';
import { ORDER_STATS_REPOSITORY } from './domain/ports/order-stats.repository.port';
import { PrismaOrderStatsRepository } from './infrastructure/prisma-order-stats.repository';

/**
 * The orders' aggregates for the dashboard overview (issue #365), read-only and apart
 * from OrdersModule (as PlatformVendorModule beside VendorsModule): the dashboard module
 * imports it for `GetOrderOverviewUseCase`, and it needs nothing but the database.
 */
@Module({
  providers: [
    GetOrderOverviewUseCase,
    PrismaOrderStatsRepository,
    {
      provide: ORDER_STATS_REPOSITORY,
      useExisting: PrismaOrderStatsRepository,
    },
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [GetOrderOverviewUseCase],
})
export class OrderStatsModule {}
