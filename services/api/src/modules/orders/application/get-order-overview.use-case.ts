import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { OrderOverview } from '../domain/order-overview.type';
import type { OrderOverviewScope } from '../domain/order-overview-scope.type';
import {
  ORDER_STATS_REPOSITORY,
  type OrderStatsRepository,
} from '../domain/ports/order-stats.repository.port';
import { summarizeOrderOverview } from '../domain/summarize-order-overview';

/** How many stores the overview ranks. */
const TOP_VENDORS = 5;

/**
 * The dashboard overview of a scope's orders over the last `days` Riyadh days, today
 * included (issue #365): four aggregate queries, then summarizeOrderOverview. Reads only.
 */
@Injectable()
export class GetOrderOverviewUseCase {
  constructor(
    @Inject(ORDER_STATS_REPOSITORY)
    private readonly stats: OrderStatsRepository,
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
    const [byDayAndStatus, deliveries, topVendors, lateOrders] =
      await Promise.all([
        this.stats.countByDayAndStatus(scope, from),
        this.stats.countDeliveriesByDay(scope, from),
        this.stats.topVendors(scope, from, TOP_VENDORS),
        this.stats.countLate(scope, today),
      ]);
    return summarizeOrderOverview({
      dates,
      byDayAndStatus,
      deliveries,
      topVendors,
      lateOrders,
    });
  }
}
