import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryOrderRefundTotals } from '../domain/fakes/in-memory-order-refund-totals.fake';
import { InMemoryOrderStatsRepository } from '../domain/fakes/in-memory-order-stats.repository.fake';
import { GetOrderOverviewUseCase } from './get-order-overview.use-case';

function setUp(now: string) {
  const stats = new InMemoryOrderStatsRepository();
  const refunds = new InMemoryOrderRefundTotals();
  const useCase = new GetOrderOverviewUseCase(
    stats,
    refunds,
    new FixedClock(new Date(now)),
  );
  return { stats, refunds, useCase };
}

describe('GetOrderOverviewUseCase', () => {
  it('reads the last days from Riyadh midnight, today included', async () => {
    // 21:00 UTC is midnight in Riyadh: the 30th has just begun.
    const { stats, useCase } = setUp('2026-11-29T21:00:00.000Z');
    const overview = await useCase.execute({ vendorId: 'vendor-1' }, 7);
    expect(overview.ordersPerDay.map((day) => day.date)).toEqual([
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
      '2026-11-30',
    ]);
    expect(stats.asked).toContainEqual({
      scope: { vendorId: 'vendor-1' },
      from: new Date('2026-11-23T21:00:00.000Z'),
    });
    expect(stats.asked).toContainEqual({
      scope: { vendorId: 'vendor-1' },
      today: '2026-11-30',
    });
  });

  it('is still the day before one millisecond before Riyadh midnight', async () => {
    const { useCase } = setUp('2026-11-29T20:59:59.999Z');
    const overview = await useCase.execute({}, 7);
    expect(overview.ordersPerDay.at(-1)?.date).toBe('2026-11-29');
  });

  it('summarizes what the repository counted, with the top five stores', async () => {
    const { stats, refunds, useCase } = setUp('2026-11-30T09:00:00.000Z');
    stats.byDayAndStatus = [
      { dayIndex: 13, status: 'delivered', orders: 3, totalHalalas: 30_000 },
      { dayIndex: 12, status: 'delivered', orders: 2, totalHalalas: 10_000 },
    ];
    const sales = (orders: number, totalHalalas: number, ids: string[]) => ({
      orders,
      totalHalalas,
      codOrders: 0,
      codTotalHalalas: 0,
      orderIds: ids,
    });
    // Today and yesterday from Riyadh midnight, as the KPIs sum them; 1,000 refunded today.
    stats.salesFrom.set(
      '2026-11-29T21:00:00.000Z',
      sales(3, 30_000, ['a', 'b', 'c']),
    );
    stats.salesFrom.set(
      '2026-11-28T21:00:00.000Z',
      sales(2, 10_000, ['d', 'e']),
    );
    refunds.refunded.set('a', 1_000);
    stats.vendors = Array.from({ length: 6 }, (_, index) => ({
      vendorId: `vendor-${index}`,
      salesHalalas: 1_000 - index,
      orders: 1,
    }));
    stats.late = 4;
    const overview = await useCase.execute({}, 14);
    expect(overview.orders).toEqual({ today: 3, yesterday: 2, change: 50 });
    expect(overview.revenue.today.halalas).toBe(29_000);
    expect(overview.revenue.yesterday.halalas).toBe(10_000);
    // 29,000 / 3 = 9,666.7, rounded down as the KPIs.
    expect(overview.averageOrderValue.today?.halalas).toBe(9_666);
    expect(overview.ordersPerDay).toHaveLength(14);
    expect(overview.topVendors).toHaveLength(5);
    expect(overview.lateOrders).toBe(4);
  });
});
