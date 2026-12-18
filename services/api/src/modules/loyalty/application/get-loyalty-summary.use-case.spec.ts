import { DEFAULT_LOYALTY_SETTINGS } from '../domain/default-loyalty-settings.constants';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { GetLoyaltySummaryUseCase } from './get-loyalty-summary.use-case';
import { earnEntry } from './loyalty-test-entry.fake';

describe('GetLoyaltySummaryUseCase', () => {
  it('totals the ledger and values what is outstanding at today’s rate', async () => {
    const ledger = new InMemoryPointsLedger();
    const expiresAt = new Date('2027-01-01T00:00:00Z');
    await ledger.append(earnEntry('u1', 300, expiresAt), 300);
    await ledger.append(earnEntry('u2', 100, expiresAt), 100);
    await ledger.append(
      {
        ...earnEntry('u1', -100, expiresAt, 'r'),
        type: 'redeem',
        expiresAt: null,
      },
      200,
    );
    const summary = await new GetLoyaltySummaryUseCase(
      ledger,
      new InMemoryLoyaltySettings({
        ...DEFAULT_LOYALTY_SETTINGS,
        halalasPerPoint: 2,
      }),
    ).execute();
    expect(summary).toEqual({
      issuedPoints: 400,
      redeemedPoints: 100,
      expiredPoints: 0,
      outstandingPoints: 300,
      outstandingValueHalalas: 600,
      membersCount: 2,
    });
  });
});
