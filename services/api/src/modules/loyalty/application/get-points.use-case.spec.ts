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
});
