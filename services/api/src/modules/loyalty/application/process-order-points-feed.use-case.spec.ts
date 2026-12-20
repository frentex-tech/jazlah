import { FixedClock } from '@common/time/fixed-clock.fake';
import { FixedPointsOrderRefunds } from '../domain/fakes/fixed-points-order-refunds.fake';
import { FixedLoyaltyFeature } from '../domain/fakes/fixed-loyalty-feature.fake';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { InMemoryOrderPointsFeed } from '../domain/fakes/in-memory-order-points-feed.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { ApplyOrderPointsUseCase } from './apply-order-points.use-case';
import { ProcessOrderPointsFeedUseCase } from './process-order-points-feed.use-case';

describe('ProcessOrderPointsFeedUseCase', () => {
  it('applies every pending entry once, also when run twice', async () => {
    const now = new Date('2026-12-18T10:00:00Z');
    const ledger = new InMemoryPointsLedger(() => now);
    const feed = new InMemoryOrderPointsFeed([
      {
        id: 'a',
        userId: 'u1',
        orderId: 'o1',
        status: 'delivered',
        baseHalalas: 10_000,
      },
      {
        id: 'b',
        userId: 'u2',
        orderId: 'o2',
        status: 'collected',
        baseHalalas: 5_000,
      },
    ]);
    const apply = new ApplyOrderPointsUseCase(
      ledger,
      new InMemoryLoyaltySettings(),
      new FixedLoyaltyFeature(),
      feed,
      new FixedPointsOrderRefunds(),
      { run: (work) => work() },
      new FixedClock(now),
    );
    const useCase = new ProcessOrderPointsFeedUseCase(feed, apply);
    await useCase.execute();
    await useCase.execute();
    expect(feed.completed).toEqual(['a', 'b']);
    expect(ledger.rows.map((row) => [row.userId, row.points])).toEqual([
      ['u1', 100],
      ['u2', 50],
    ]);
  });
});
