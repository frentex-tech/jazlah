import type { Money } from '@common/money/money';
import type { DayComparison } from './day-comparison.type';
import type { OrderStatusGroup } from './order-status-group.type';
import type { VendorSales } from './vendor-sales.type';

/**
 * The dashboard overview of a scope's orders (summarizeOrderOverview). Orders count by
 * the Riyadh day they were placed; unpaid `pending_payment` orders are never counted and
 * cancelled or returned ones are not sales (ORDER_OVERVIEW_STATUSES).
 */
export type OrderOverview = Readonly<{
  /** Orders placed. */
  orders: DayComparison<number>;
  /** Sales: the totals (VAT and delivery included) of the orders that count as sales. */
  revenue: DayComparison<Money>;
  /** Sales divided by their orders, half a halala up; null on a day without sales. */
  averageOrderValue: DayComparison<Money | null>;
  /** Share of the day's hand-overs made on or before the fulfilment day, in percent (one decimal); null on a day without hand-overs; `change` in points. */
  onTimeDeliveryPercent: DayComparison<number | null>;
  /** Orders placed on each day of the window, oldest first, zero-filled. */
  ordersPerDay: ReadonlyArray<Readonly<{ date: string; orders: number }>>;
  /** Today's orders by status group. */
  todayByStatus: Readonly<Record<OrderStatusGroup, number>>;
  /** The stores with the most sales over the window, biggest first. */
  topVendors: readonly VendorSales[];
  /** Open orders whose fulfilment day has passed. */
  lateOrders: number;
}>;
