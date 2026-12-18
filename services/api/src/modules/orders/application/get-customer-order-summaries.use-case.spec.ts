import { InMemoryOrderStatsRepository } from '../domain/fakes/in-memory-order-stats.repository.fake';
import { GetCustomerOrderSummariesUseCase } from './get-customer-order-summaries.use-case';

describe('GetCustomerOrderSummariesUseCase', () => {
  const at = new Date('2026-12-18T09:00:00.000Z');

  function setUp() {
    const stats = new InMemoryOrderStatsRepository();
    return { stats, useCase: new GetCustomerOrderSummariesUseCase(stats) };
  }

  it('nets the refunds out of what each customer spent, to the halala', async () => {
    const { stats, useCase } = setUp();
    stats.customers = [
      {
        userId: 'a',
        orders: 3,
        totalHalalas: 120_001,
        refundedHalalas: 20_000,
        lastOrderAt: at,
      },
    ];

    const summaries = await useCase.execute(['a']);

    expect(summaries.get('a')).toEqual({
      ordersCount: 3,
      spentHalalas: 100_001,
      lastOrderAt: at,
    });
  });

  it('answers zeros for a customer without orders, keeping the order asked', async () => {
    const { stats, useCase } = setUp();
    stats.customers = [
      {
        userId: 'b',
        orders: 1,
        totalHalalas: 0,
        refundedHalalas: 0,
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
    const { stats, useCase } = setUp();

    expect((await useCase.execute([])).size).toBe(0);
    expect(stats.askedCustomers).toEqual([]);
  });
});
