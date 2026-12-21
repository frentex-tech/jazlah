import { Money } from '@common/money/money';
import { DEFAULT_LOYALTY_SETTINGS } from '../domain/default-loyalty-settings.constants';
import { FixedLoyaltyFeature } from '../domain/fakes/fixed-loyalty-feature.fake';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { ReadPointsToEarnUseCase } from './read-points-to-earn.use-case';

describe('ReadPointsToEarnUseCase', () => {
  it('answers the points each amount earns, rounded down, as an order earns them', async () => {
    const settings = new InMemoryLoyaltySettings({
      ...DEFAULT_LOYALTY_SETTINGS,
      pointsPerRiyal: 2,
    });
    const read = new ReadPointsToEarnUseCase(
      new FixedLoyaltyFeature(),
      settings,
    );

    expect(
      await read.execute([Money.of(95_099), Money.of(49), Money.of(0)]),
    ).toEqual([1901, 0, 0]);
  });

  it('answers null while the loyalty flag is off', async () => {
    const read = new ReadPointsToEarnUseCase(
      new FixedLoyaltyFeature(false),
      new InMemoryLoyaltySettings(),
    );

    expect(await read.execute([Money.of(95_000)])).toBeNull();
  });
});
