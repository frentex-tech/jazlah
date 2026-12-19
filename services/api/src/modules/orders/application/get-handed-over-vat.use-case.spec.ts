import { InMemoryOrderStatsRepository } from '../domain/fakes/in-memory-order-stats.repository.fake';
import { GetHandedOverVatUseCase } from './get-handed-over-vat.use-case';

describe('GetHandedOverVatUseCase', () => {
  it('asks from the first Riyadh midnight to the one after the last day, dating each day', async () => {
    const stats = new InMemoryOrderStatsRepository();
    stats.vatDays = [
      { dayIndex: 1, orders: 1, totalHalalas: 11_500, vatHalalas: 1_500 },
      { dayIndex: 0, orders: 2, totalHalalas: 23_000, vatHalalas: 3_000 },
    ];

    const days = await new GetHandedOverVatUseCase(stats).execute(
      '2026-12-17',
      '2026-12-18',
    );

    expect(stats.askedRanges).toEqual([
      {
        from: new Date('2026-12-16T21:00:00.000Z'),
        to: new Date('2026-12-18T21:00:00.000Z'),
      },
    ]);
    expect(days).toEqual([
      {
        date: '2026-12-17',
        orders: 2,
        totalHalalas: 23_000,
        vatHalalas: 3_000,
      },
      {
        date: '2026-12-18',
        orders: 1,
        totalHalalas: 11_500,
        vatHalalas: 1_500,
      },
    ]);
  });
});
