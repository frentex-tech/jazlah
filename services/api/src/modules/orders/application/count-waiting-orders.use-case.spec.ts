import { InMemoryOrderStatsRepository } from '../domain/fakes/in-memory-order-stats.repository.fake';
import { CountWaitingOrdersUseCase } from './count-waiting-orders.use-case';
it('reads the waiting aggregate only for the requested store', async () => {
  const stats = new InMemoryOrderStatsRepository();
  const own = { count: 2, firstDate: '2025-03-13' };
  stats.waitingByVendor.set('a', own);
  const useCase = new CountWaitingOrdersUseCase(stats);
  expect(await useCase.execute('a')).toEqual(own);
  expect(await useCase.execute('b')).toEqual({ count: 0, firstDate: null });
});
