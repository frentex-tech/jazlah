import { InMemoryOrderRefundTotals } from '../domain/fakes/in-memory-order-refund-totals.fake';
import { InMemoryOrderStatsRepository } from '../domain/fakes/in-memory-order-stats.repository.fake';
import { GetCustomerOrderSummariesUseCase } from './get-customer-order-summaries.use-case';

describe('GetCustomerOrderSummariesUseCase', () => {
  const at = new Date('2026-12-18T09:00:00.000Z');

  function setUp() {
    const stats = new InMemoryOrderStatsRepository();
    const refunds = new InMemoryOrderRefundTotals();
    return {
      stats,
      refunds,
      useCase: new GetCustomerOrderSummariesUseCase(stats, refunds),
    };
  }

  it('nets each customer’s own refunds (partial, several) out of what they spent, in one read', async () => {
    const { stats, refunds, useCase } = setUp();
    stats.customers = [
      {
        userId: 'a',
        orders: 3,
        totalHalalas: 120_001,
        saleOrderIds: ['a1', 'a2'],
        lastOrderAt: at,
      },
      {
        userId: 'c',
        orders: 1,
        totalHalalas: 5_000,
        saleOrderIds: ['c1'],
        lastOrderAt: at,
      },
    ];
    // a1 partly refunded, a2 refunded twice (summed by the refunds module); c1 none.
    refunds.refunded = new Map([
      ['a1', 1],
      ['a2', 19_999],
    ]);

    const summaries = await useCase.execute(['a', 'c']);

    expect(summaries.get('a')).toEqual({
      ordersCount: 3,
      spentHalalas: 100_001,
      lastOrderAt: at,
    });
    expect(summaries.get('c')).toEqual({
      ordersCount: 1,
      spentHalalas: 5_000,
      lastOrderAt: at,
    });
    expect(refunds.asked).toEqual([['a1', 'a2', 'c1']]);
  });

  it('answers zeros for a customer without orders, keeping the order asked', async () => {
    const { stats, useCase } = setUp();
    stats.customers = [
      {
        userId: 'b',
        orders: 1,
        totalHalalas: 0,
        saleOrderIds: [],
        lastOrderAt: at,
      },
    ];

    const summaries = await useCase.execute(['a', 'b']);

    expect([...summaries.keys()]).toEqual(['a', 'b']);
    expect(summaries.get('a')).toEqual({
      ordersCount: 0,
      spentHalalas: 0,
      lastOrderAt: null,
    });
  });

  it('asks the repository nothing for no customers', async () => {
    const { stats, refunds, useCase } = setUp();

    expect((await useCase.execute([])).size).toBe(0);
    expect(stats.askedCustomers).toEqual([]);
    expect(refunds.asked).toEqual([]);
  });
});
