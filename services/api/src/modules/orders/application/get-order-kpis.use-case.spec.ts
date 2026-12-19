import { InMemoryOrderRefundTotals } from '../domain/fakes/in-memory-order-refund-totals.fake';
import { InMemoryOrderStatsRepository } from '../domain/fakes/in-memory-order-stats.repository.fake';
import { GetOrderKpisUseCase } from './get-order-kpis.use-case';

describe('GetOrderKpisUseCase', () => {
  it('reads from the first day’s Riyadh midnight to the midnight after the last day', async () => {
    const stats = new InMemoryOrderStatsRepository();
    await new GetOrderKpisUseCase(
      stats,
      new InMemoryOrderRefundTotals(),
    ).execute('2026-12-01', '2026-12-31');
    // Riyadh is UTC+3: midnight is 21:00 UTC the day before.
    const range = {
      from: new Date('2026-11-30T21:00:00.000Z'),
      to: new Date('2026-12-31T21:00:00.000Z'),
    };
    expect(stats.askedRanges).toEqual([range, { ...range, limit: 10 }]);
  });

  it('reads one whole day when from equals to', async () => {
    const stats = new InMemoryOrderStatsRepository();
    await new GetOrderKpisUseCase(
      stats,
      new InMemoryOrderRefundTotals(),
    ).execute('2026-12-18', '2026-12-18');
    expect(stats.askedRanges[0]).toEqual({
      from: new Date('2026-12-17T21:00:00.000Z'),
      to: new Date('2026-12-18T21:00:00.000Z'),
    });
  });

  it('returns the sales net of the counted orders’ refunds, and at most ten products', async () => {
    const stats = new InMemoryOrderStatsRepository();
    const refunds = new InMemoryOrderRefundTotals();
    stats.sales = {
      orders: 3,
      totalHalalas: 90_000,
      codOrders: 1,
      codTotalHalalas: 20_000,
      orderIds: ['o1', 'o2', 'o3'],
    };
    // A partial refund of o1, two of o2 already summed, none of o3; o9 is not counted.
    refunds.refunded = new Map([
      ['o1', 1],
      ['o2', 4_999],
      ['o9', 70_000],
    ]);
    stats.products = Array.from({ length: 12 }, (_, index) => ({
      productId: `p${index}`,
      name: { ar: `منتج ${index}`, en: `Product ${index}` },
      quantity: 12 - index,
      salesHalalas: (12 - index) * 1_000,
    }));
    const kpis = await new GetOrderKpisUseCase(stats, refunds).execute(
      '2026-12-01',
      '2026-12-07',
    );
    expect(kpis.sales).toEqual({
      orders: 3,
      totalHalalas: 90_000,
      codOrders: 1,
      codTotalHalalas: 20_000,
      refundedHalalas: 5_000,
    });
    expect(refunds.asked).toEqual([['o1', 'o2', 'o3']]);
    expect(kpis.topProducts.map((product) => product.productId)).toEqual(
      stats.products.slice(0, 10).map((product) => product.productId),
    );
  });
});
