import { ORDER_OVERVIEW_STATUSES } from './order-overview-statuses.constants';
import { ORDER_STATUSES } from './order-statuses.constants';
import type { OrderDayStatusCount } from './order-day-status-count.type';
import { summarizeOrderOverview } from './summarize-order-overview';

const DATES = ['2026-11-28', '2026-11-29', '2026-11-30'];
const row = (
  dayIndex: number,
  status: OrderDayStatusCount['status'],
  orders: number,
  totalHalalas: number,
): OrderDayStatusCount => ({ dayIndex, status, orders, totalHalalas });
const sales = (orders: number, totalHalalas: number, refundedHalalas = 0) => ({
  orders,
  totalHalalas,
  refundedHalalas,
  codOrders: 0,
  codTotalHalalas: 0,
});
const empty = {
  dates: DATES,
  sales: { today: sales(0, 0), yesterday: sales(0, 0) },
  byDayAndStatus: [],
  deliveries: [],
  topVendors: [],
  lateOrders: 0,
};

describe('summarizeOrderOverview', () => {
  it('puts every counted status in exactly one chart group, and pending_payment in none', () => {
    const grouped = Object.values(ORDER_OVERVIEW_STATUSES.groups).flat();
    const counted = ORDER_STATUSES.filter((s) => s !== 'pending_payment');
    expect([...grouped].sort()).toEqual([...counted].sort());
  });

  it('takes today and yesterday from the KPIs’ sales, and charts the same orders', () => {
    const overview = summarizeOrderOverview({
      ...empty,
      // Today: three sales of 25,001, 1 refunded; the cancelled and unpaid ones are not sales.
      sales: { today: sales(3, 25_001, 1), yesterday: sales(2, 20_000) },
      byDayAndStatus: [
        row(1, 'delivered', 2, 20_000),
        row(2, 'new', 1, 10_001),
        row(2, 'delivered', 1, 10_000),
        row(2, 'out_for_delivery', 1, 5_000),
        row(2, 'cancelled', 2, 99_999),
        row(2, 'pending_payment', 4, 50_000),
      ],
    });
    expect(overview.orders).toEqual({ today: 3, yesterday: 2, change: 50 });
    expect(overview.revenue.today.halalas).toBe(25_000);
    expect(overview.revenue.yesterday.halalas).toBe(20_000);
    expect(overview.revenue.change).toBe(25);
    // 25,000 / 3 = 8,333.3, rounded down as the KPIs.
    expect(overview.averageOrderValue.today?.halalas).toBe(8_333);
    expect(overview.averageOrderValue.yesterday?.halalas).toBe(10_000);
    expect(overview.averageOrderValue.change).toBe(-16.7);
    // The status chart still shows today's cancelled orders.
    expect(overview.todayByStatus).toEqual({
      delivered: 1,
      preparing: 1,
      onTheWay: 1,
      cancelled: 2,
    });
    expect(overview.ordersPerDay).toEqual([
      { date: '2026-11-28', orders: 0 },
      { date: '2026-11-29', orders: 2 },
      { date: '2026-11-30', orders: 3 },
    ]);
  });

  it('has no change against an empty yesterday and no average without sales', () => {
    const overview = summarizeOrderOverview({
      ...empty,
      byDayAndStatus: [row(2, 'cancelled', 1, 1_000)],
    });
    expect(overview.orders).toEqual({ today: 0, yesterday: 0, change: null });
    expect(overview.ordersPerDay.at(-1)).toEqual({
      date: '2026-11-30',
      orders: 0,
    });
    expect(overview.revenue.today.halalas).toBe(0);
    expect(overview.revenue.change).toBeNull();
    expect(overview.averageOrderValue).toEqual({
      today: null,
      yesterday: null,
      change: null,
    });
  });

  it('counts a hand-over on time on or before its fulfilment day, late after it', () => {
    const overview = summarizeOrderOverview({
      ...empty,
      deliveries: [
        { dayIndex: 2, fulfilmentDate: '2026-11-30', orders: 2 },
        { dayIndex: 2, fulfilmentDate: '2026-12-01', orders: 1 },
        { dayIndex: 2, fulfilmentDate: '2026-11-29', orders: 1 },
        { dayIndex: 1, fulfilmentDate: '2026-11-28', orders: 1 },
        { dayIndex: 1, fulfilmentDate: '2026-11-29', orders: 1 },
      ],
    });
    expect(overview.onTimeDeliveryPercent).toEqual({
      today: 75,
      yesterday: 50,
      change: 25,
    });
  });

  it('has no on-time share on a day without hand-overs', () => {
    expect(summarizeOrderOverview(empty).onTimeDeliveryPercent).toEqual({
      today: null,
      yesterday: null,
      change: null,
    });
  });

  it('refuses a window without a yesterday', () => {
    expect(() =>
      summarizeOrderOverview({ ...empty, dates: ['2026-11-30'] }),
    ).toThrow(RangeError);
  });
});
