import { InMemoryOrderStatsRepository } from '../domain/fakes/in-memory-order-stats.repository.fake';
import { FindOccasionOrdersNumberedUseCase } from './find-occasion-orders-numbered.use-case';

function setUp() {
  const stats = new InMemoryOrderStatsRepository();
  stats.occasionOrders = [
    { id: 'b', number: 'JZ-270105-0019' },
    { id: 'a', number: 'JZ-270104-0019' },
    { id: 'c', number: 'JZ-270104-0020' },
  ];
  return new FindOccasionOrdersNumberedUseCase(stats);
}

describe('FindOccasionOrdersNumberedUseCase', () => {
  it('matches the whole number in any case, and a suffix, up to the limit', async () => {
    const useCase = setUp();
    expect(await useCase.execute(' jz-270104-0019 ', 10)).toEqual(['a']);
    expect(await useCase.execute('0019', 10)).toEqual(['b', 'a']);
    expect(await useCase.execute('0019', 1)).toEqual(['b']);
  });

  it('finds nothing for text without a digit or no match', async () => {
    const useCase = setUp();
    expect(await useCase.execute('خالد', 10)).toEqual([]);
    expect(await useCase.execute('JZ-', 10)).toEqual([]);
    expect(await useCase.execute('9999', 10)).toEqual([]);
  });
});
