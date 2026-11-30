import type { OrderDayStatusCount } from '../order-day-status-count.type';
import type { OrderDeliveryDayCount } from '../order-delivery-day-count.type';
import type { OrderOverviewScope } from '../order-overview-scope.type';
import type { OrderStatsRepository } from '../ports/order-stats.repository.port';
import type { VendorSales } from '../vendor-sales.type';

/**
 * `OrderStatsRepository` for unit tests: answers the aggregates a test sets (the summing
 * itself is SQL, proven by test/dashboard.e2e-spec.ts) and records what it was asked.
 */
export class InMemoryOrderStatsRepository implements OrderStatsRepository {
  byDayAndStatus: OrderDayStatusCount[] = [];
  deliveries: OrderDeliveryDayCount[] = [];
  vendors: VendorSales[] = [];
  late = 0;
  readonly asked: { scope: OrderOverviewScope; from?: Date; today?: string }[] =
    [];

  countByDayAndStatus(
    scope: OrderOverviewScope,
    from: Date,
  ): Promise<OrderDayStatusCount[]> {
    this.asked.push({ scope, from });
    return Promise.resolve(this.byDayAndStatus);
  }

  countDeliveriesByDay(
    scope: OrderOverviewScope,
    from: Date,
  ): Promise<OrderDeliveryDayCount[]> {
    this.asked.push({ scope, from });
    return Promise.resolve(this.deliveries);
  }

  topVendors(
    scope: OrderOverviewScope,
    from: Date,
    limit: number,
  ): Promise<VendorSales[]> {
    this.asked.push({ scope, from });
    return Promise.resolve(this.vendors.slice(0, limit));
  }

  countLate(scope: OrderOverviewScope, today: string): Promise<number> {
    this.asked.push({ scope, today });
    return Promise.resolve(this.late);
  }
}
