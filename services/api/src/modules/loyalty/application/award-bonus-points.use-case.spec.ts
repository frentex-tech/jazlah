import { FixedClock } from '@common/time/fixed-clock.fake';
import { DEFAULT_LOYALTY_SETTINGS } from '../domain/default-loyalty-settings.constants';
import { FixedLoyaltyFeature } from '../domain/fakes/fixed-loyalty-feature.fake';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { AwardBonusPointsUseCase } from './award-bonus-points.use-case';

const NOW = new Date('2026-12-18T10:00:00Z');

function setup(enabled = true, charityContributionPoints = 20) {
  const ledger = new InMemoryPointsLedger(() => NOW);
  const useCase = new AwardBonusPointsUseCase(
    ledger,
    new InMemoryLoyaltySettings({
      ...DEFAULT_LOYALTY_SETTINGS,
      charityContributionPoints,
    }),
    new FixedLoyaltyFeature(enabled),
    { run: (work) => work() },
    new FixedClock(NOW),
  );
  return { ledger, useCase };
}

describe('AwardBonusPointsUseCase', () => {
  it('credits the bonus once per reference, expiring 365 Riyadh days later', async () => {
    const { ledger, useCase } = setup();
    await useCase.execute('user-1', 'charity_contribution', 'contribution-1');
    await useCase.execute('user-1', 'charity_contribution', 'contribution-1');
    expect(ledger.rows).toMatchObject([
      {
        type: 'bonus',
        points: 20,
        balanceAfterPoints: 20,
        orderId: null,
        expiresAt: new Date('2027-12-17T21:00:00Z'),
        idempotencyKey: 'bonus:charity_contribution:contribution-1',
      },
    ]);
    await useCase.execute('user-1', 'charity_contribution', 'contribution-2');
    expect(ledger.balances.get('user-1')).toBe(40);
  });

  it('credits nothing while the flag is off or the bonus is 0', async () => {
    const off = setup(false);
    await off.useCase.execute('user-1', 'charity_contribution', 'c-1');
    expect(off.ledger.rows).toEqual([]);
    const zero = setup(true, 0);
    await zero.useCase.execute('user-1', 'charity_contribution', 'c-1');
    expect(zero.ledger.rows).toEqual([]);
  });
});
