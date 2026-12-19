import type { Money } from '@common/money/money';
import { netSalesOf } from './net-sales-of';
import type { OrderDayStatusCount } from './order-day-status-count.type';
import type { OrderDeliveryDayCount } from './order-delivery-day-count.type';
import { ORDER_OVERVIEW_STATUSES } from './order-overview-statuses.constants';
import type { OrderOverview } from './order-overview.type';
import type { OrderStatus } from './order-status.type';
import type { OrderSalesTotals } from './order-sales-totals.type';
import type { OrderStatusGroup } from './order-status-group.type';
import { percentChange } from './percent-change';
import type { VendorSales } from './vendor-sales.type';

const UNCOUNTED: readonly OrderStatus[] = ORDER_OVERVIEW_STATUSES.uncounted;
const NO_REVENUE: readonly OrderStatus[] = ORDER_OVERVIEW_STATUSES.noRevenue;
const GROUPS = Object.entries(ORDER_OVERVIEW_STATUSES.groups) as [
  OrderStatusGroup,
  readonly OrderStatus[],
][];

/**
 * The overview from the database's aggregates (OrderStatsRepository). `dates` are the
 * window's Riyadh days, oldest first, today last (at least two: yesterday is compared);
 * a row's `dayIndex` points into them. Orders, sales and the average of today and
 * yesterday are `sales` (the KPIs' rule, netSalesOf); the chart per day counts the same
 * orders (not cancelled, returned or unpaid). A hand-over is on time when its Riyadh day
 * is on or before the order's fulfilment day.
 */
export function summarizeOrderOverview(
  input: Readonly<{
    dates: readonly string[];
    sales: Readonly<{ today: OrderSalesTotals; yesterday: OrderSalesTotals }>;
    byDayAndStatus: readonly OrderDayStatusCount[];
    deliveries: readonly OrderDeliveryDayCount[];
    topVendors: readonly VendorSales[];
    lateOrders: number;
  }>,
): OrderOverview {
  const { dates } = input;
  if (dates.length < 2) {
    throw new RangeError('An overview window has at least two days');
  }
  const today = dates.length - 1;
  const yesterday = today - 1;
  const counted = input.byDayAndStatus.filter(
    (row) => !UNCOUNTED.includes(row.status),
  );
  // The chart counts sales, as the KPIs do: cancelled and returned orders are not sales.
  const ordersOn = (day: number) =>
    sumOf(
      counted
        .filter(
          (row) => row.dayIndex === day && !NO_REVENUE.includes(row.status),
        )
        .map((r) => r.orders),
    );
  const todayNet = netSalesOf(input.sales.today);
  const yesterdayNet = netSalesOf(input.sales.yesterday);
  const onTimeOn = (day: number): number | null => {
    const handedOver = input.deliveries.filter((row) => row.dayIndex === day);
    const all = sumOf(handedOver.map((row) => row.orders));
    const onTime = sumOf(
      handedOver
        .filter((row) => (dates[day] ?? '') <= row.fulfilmentDate)
        .map((row) => row.orders),
    );
    return all === 0 ? null : Math.round((onTime / all) * 1000) / 10;
  };

  const orders = {
    today: input.sales.today.orders,
    yesterday: input.sales.yesterday.orders,
  };
  const revenue: { today: Money; yesterday: Money } = {
    today: todayNet.net,
    yesterday: yesterdayNet.net,
  };
  const average = { today: todayNet.average, yesterday: yesterdayNet.average };
  const onTime = { today: onTimeOn(today), yesterday: onTimeOn(yesterday) };
  const todayRows = counted.filter((row) => row.dayIndex === today);
  return {
    orders: {
      ...orders,
      change: percentChange(orders.today, orders.yesterday),
    },
    revenue: {
      ...revenue,
      change: percentChange(revenue.today.halalas, revenue.yesterday.halalas),
    },
    averageOrderValue: {
      ...average,
      change: percentChange(
        average.today?.halalas ?? null,
        average.yesterday?.halalas ?? null,
      ),
    },
    onTimeDeliveryPercent: {
      ...onTime,
      change:
        onTime.today === null || onTime.yesterday === null
          ? null
          : Math.round((onTime.today - onTime.yesterday) * 10) / 10,
    },
    ordersPerDay: dates.map((date, day) => ({ date, orders: ordersOn(day) })),
    todayByStatus: Object.fromEntries(
      GROUPS.map(([group, statuses]) => [
        group,
        sumOf(
          todayRows
            .filter((row) => statuses.includes(row.status))
            .map((row) => row.orders),
        ),
      ]),
    ) as Record<OrderStatusGroup, number>,
    topVendors: input.topVendors,
    lateOrders: input.lateOrders,
  };
}

function sumOf(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
