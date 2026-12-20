import { FixedClock } from '@common/time/fixed-clock.fake';
import { DEFAULT_LOYALTY_SETTINGS } from '../domain/default-loyalty-settings.constants';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { GetPointsUseCase } from './get-points.use-case';
import { earnEntry } from './loyalty-test-entry.fake';

const NOW = new Date('2026-12-18T10:00:00Z');

describe('GetPointsUseCase', () => {
  it('answers the balance, what expires within 30 days and when, and the rules', async () => {
    const ledger = new InMemoryPointsLedger(() => NOW);
    const soon = new Date('2027-01-05T21:00:00Z');
    await ledger.append(earnEntry('u1', 300, soon), 300);
    await ledger.append(
      earnEntry('u1', 500, new Date('2027-06-01T21:00:00Z')),
      800,
    );
    const view = await new GetPointsUseCase(
      ledger,
      new InMemoryLoyaltySettings(),
      new FixedClock(NOW),
    ).execute('u1');
    expect(view).toEqual({
      balance: { balancePoints: 800, expiringPoints: 300, expiringAt: soon },
      tier: {
        current: 'silver',
        nextTier: 'gold',
        pointsToNext: 4_200,
        earnedPoints12m: 800,
        nextThreshold: 5_000,
      },
      settings: DEFAULT_LOYALTY_SETTINGS,
    });
  });

  it('answers zero for a customer without points', async () => {
    const view = await new GetPointsUseCase(
      new InMemoryPointsLedger(),
      new InMemoryLoyaltySettings(),
      new FixedClock(NOW),
    ).execute('nobody');
    expect(view.balance).toEqual({
      balancePoints: 0,
      expiringPoints: 0,
      expiringAt: null,
    });
  });

  it('counts the points earned in the last 365 days for the tier', async () => {
    let at = new Date('2025-12-17T10:00:00Z');
    const ledger = new InMemoryPointsLedger(() => at);
    const expiresAt = new Date('2027-12-01T21:00:00Z');
    // A day more than 365 days before NOW: out of the window.
    await ledger.append(earnEntry('u1', 9_000, expiresAt, 'earn:old'), 9_000);
    at = new Date('2026-06-01T10:00:00Z');
    await ledger.append(earnEntry('u1', 6_000, expiresAt, 'earn:a'), 15_000);
    await ledger.append(
      { ...earnEntry('u1', 100, expiresAt, 'bonus:a'), type: 'bonus' },
      15_100,
    );
    // A returned order takes its earn back; giving redeemed points back is not earning.
    await ledger.append(
      {
        ...earnEntry('u1', -1_000, expiresAt, 'reversal:earn:a'),
        type: 'reversal',
      },
      14_100,
    );
    await ledger.append(
      {
        ...earnEntry('u1', 700, expiresAt, 'reversal:redeem:a'),
        type: 'reversal',
      },
      14_800,
    );
    await ledger.append(
      { ...earnEntry('u1', 400, expiresAt, 'admin:a'), type: 'admin_credit' },
      15_200,
    );
    const view = await new GetPointsUseCase(
      ledger,
      new InMemoryLoyaltySettings(),
      new FixedClock(NOW),
    ).execute('u1');
    expect(view.tier).toEqual({
      current: 'gold',
      nextTier: 'platinum',
      pointsToNext: 9_900,
      earnedPoints12m: 5_100,
      nextThreshold: 15_000,
    });
  });
});
