import type { CountedOrderSales } from '../counted-order-sales.type';
import type { CustomerOrderTotals } from '../customer-order-totals.type';
import type { HandedOverDayVat } from '../handed-over-day-vat.type';
import type { OrderDayStatusCount } from '../order-day-status-count.type';
import type { OrderDeliveryDayCount } from '../order-delivery-day-count.type';
import type { OrderOverviewScope } from '../order-overview-scope.type';
import type { OrderReference } from '../order-reference.type';
import type { ProductSales } from '../product-sales.type';
import type { VendorSales } from '../vendor-sales.type';

/** Injection token of the OrderStatsRepository. */
export const ORDER_STATS_REPOSITORY = Symbol('ORDER_STATS_REPOSITORY');

/**
 * Aggregates over orders for the dashboard overview, summed in the database. A window
 * starts at `from` (a Riyadh midnight) and is cut into 24-hour days counted from 0
 * (Riyadh has no daylight saving time, RIYADH_UTC_OFFSET_MS); nothing is read before it.
 */
export interface OrderStatsRepository {
  waitingOrders(
    vendorId: string,
  ): Promise<{ count: number; firstDate: string | null }>;
  /** Orders placed since `from`, by day of placing and current status. */
  countByDayAndStatus(
    scope: OrderOverviewScope,
    from: Date,
  ): Promise<OrderDayStatusCount[]>;

  /** Orders moved to `delivered` or `collected` since `from`, by day of that move and fulfilment day. */
  countDeliveriesByDay(
    scope: OrderOverviewScope,
    from: Date,
  ): Promise<OrderDeliveryDayCount[]>;

  /** The `limit` stores with the most sales since `from` (ORDER_OVERVIEW_STATUSES), biggest first, ties by id. */
  topVendors(
    scope: OrderOverviewScope,
    from: Date,
    limit: number,
  ): Promise<VendorSales[]>;

  /** Open orders (not final, not uncounted) whose fulfilment day is before `today` (`yyyy-MM-dd`). */
  countLate(scope: OrderOverviewScope, today: string): Promise<number>;

  /** A scope's orders (every store by default) placed in [from, to) that count as sales, the cash-on-delivery part and their ids. */
  sumSales(
    from: Date,
    to: Date,
    scope?: OrderOverviewScope,
  ): Promise<CountedOrderSales>;

  /** The `limit` products with the most line sales in those orders, biggest first, ties by id. */
  topProducts(from: Date, to: Date, limit: number): Promise<ProductSales[]>;

  /** The totals of each of these customers who placed an order; the others are left out. */
  totalsByCustomer(userIds: readonly string[]): Promise<CustomerOrderTotals[]>;

  /** Orders moved to `delivered` or `collected` in [from, to), by day of that move; days without any are left out. */
  vatByDay(from: Date, to: Date): Promise<HandedOverDayVat[]>;

  /** Those of these orders ever moved to `delivered` or `collected`. */
  handedOverAmong(orderIds: readonly string[]): Promise<string[]>;

  /** The number and total of each of these orders that exists. */
  referencesOf(orderIds: readonly string[]): Promise<OrderReference[]>;

  /** The ids of up to `limit` occasion orders whose number ends with `text`, case-insensitively (the whole number too), newest first. */
  occasionOrdersNumbered(text: string, limit: number): Promise<string[]>;
}
