import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { OrderOverview } from '../domain/order-overview.type';
import type { OrderOverviewScope } from '../domain/order-overview-scope.type';
import {
  ORDER_REFUND_TOTALS,
  type OrderRefundTotals,
} from '../domain/ports/order-refund-totals.port';
import {
  ORDER_STATS_REPOSITORY,
  type OrderStatsRepository,
} from '../domain/ports/order-stats.repository.port';
import { summarizeOrderOverview } from '../domain/summarize-order-overview';
import { sumNetSales } from './sum-net-sales';

/** How many stores the overview ranks. */
const TOP_VENDORS = 5;

/**
 * The dashboard overview of a scope's orders over the last `days` Riyadh days, today
 * included (issue #365): the aggregate queries, then summarizeOrderOverview. Today's and
 * yesterday's sales are the KPIs' (sumNetSales: net of succeeded refunds, cancelled and
 * returned orders left out), so the two agree. Reads only.
 */
@Injectable()
export class GetOrderOverviewUseCase {
  constructor(
    @Inject(ORDER_STATS_REPOSITORY)
    private readonly stats: OrderStatsRepository,
    @Inject(ORDER_REFUND_TOTALS)
    private readonly refunds: OrderRefundTotals,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    scope: OrderOverviewScope,
    days: number,
  ): Promise<OrderOverview> {
    const today = RiyadhCalendar.dateOf(this.clock.now());
    const dates = Array.from({ length: days }, (_, index) =>
      RiyadhCalendar.addDays(today, index - days + 1),
    );
    const from = RiyadhCalendar.startOf(dates[0] ?? today);
    const yesterdayStart = RiyadhCalendar.startOf(
      RiyadhCalendar.addDays(today, -1),
    );
    const todayStart = RiyadhCalendar.startOf(today);
    const tomorrowStart = RiyadhCalendar.startOf(
      RiyadhCalendar.addDays(today, 1),
    );
    const [
      byDayAndStatus,
      deliveries,
      topVendors,
      lateOrders,
      salesToday,
      salesYesterday,
    ] = await Promise.all([
      this.stats.countByDayAndStatus(scope, from),
      this.stats.countDeliveriesByDay(scope, from),
      this.stats.topVendors(scope, from, TOP_VENDORS),
      this.stats.countLate(scope, today),
      sumNetSales(this.stats, this.refunds, todayStart, tomorrowStart, scope),
      sumNetSales(this.stats, this.refunds, yesterdayStart, todayStart, scope),
    ]);
    return summarizeOrderOverview({
      dates,
      sales: { today: salesToday, yesterday: salesYesterday },
      byDayAndStatus,
      deliveries,
      topVendors,
      lateOrders,
    });
  }
}
