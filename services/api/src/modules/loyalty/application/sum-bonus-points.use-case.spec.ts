import { FixedClock } from '@common/time/fixed-clock.fake';
import { DEFAULT_LOYALTY_SETTINGS } from '../domain/default-loyalty-settings.constants';
import { FixedLoyaltyFeature } from '../domain/fakes/fixed-loyalty-feature.fake';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { AwardBonusPointsUseCase } from './award-bonus-points.use-case';
import { SumBonusPointsUseCase } from './sum-bonus-points.use-case';

describe('SumBonusPointsUseCase', () => {
  it("sums one action's bonus points given since a moment", async () => {
    let now = new Date('2026-12-01T10:00:00Z');
    const ledger = new InMemoryPointsLedger(() => now);
    const award = new AwardBonusPointsUseCase(
      ledger,
      new InMemoryLoyaltySettings(DEFAULT_LOYALTY_SETTINGS),
      new FixedLoyaltyFeature(true),
      { run: (work) => work() },
      new FixedClock(now),
    );
    await award.execute('user-1', 'story_published', 'story-old');
    now = new Date('2026-12-18T10:00:00Z');
    await award.execute('user-1', 'story_published', 'story-1');
    await award.execute('user-2', 'story_published', 'story-2');
    await award.execute('user-1', 'charity_contribution', 'contribution-1');

    const sum = new SumBonusPointsUseCase(ledger);

    expect(
      await sum.execute('story_published', new Date('2026-12-10T00:00:00Z')),
    ).toBe(2 * DEFAULT_LOYALTY_SETTINGS.storyPublishedPoints);
    expect(
      await sum.execute('story_published', new Date('2026-11-01T00:00:00Z')),
    ).toBe(3 * DEFAULT_LOYALTY_SETTINGS.storyPublishedPoints);
  });
});
