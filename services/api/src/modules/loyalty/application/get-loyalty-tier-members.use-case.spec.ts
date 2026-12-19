import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { GetLoyaltyTierMembersUseCase } from './get-loyalty-tier-members.use-case';
import { earnEntry } from './loyalty-test-entry.fake';

const NOW = new Date('2026-12-18T10:00:00Z');
const EXPIRES = new Date('2027-12-01T21:00:00Z');

describe('GetLoyaltyTierMembersUseCase', () => {
  async function members(tier: 'silver' | 'gold' | 'platinum') {
    let at = new Date('2025-12-01T10:00:00Z');
    const ledger = new InMemoryPointsLedger(() => at);
    // Out of the 365-day window: does not lift u3 to platinum.
    await ledger.append(earnEntry('u3', 20_000, EXPIRES, 'earn:old'), 20_000);
    at = new Date('2026-11-01T10:00:00Z');
    await ledger.append(earnEntry('u1', 5_000, EXPIRES, 'earn:u1'), 5_000);
    await ledger.append(earnEntry('u2', 15_000, EXPIRES, 'earn:u2'), 15_000);
    return new GetLoyaltyTierMembersUseCase(
      ledger,
      new InMemoryLoyaltySettings(),
      new FixedClock(NOW),
    ).execute(['u1', 'u2', 'u3', 'u4'], tier);
  }

  it('keeps the customers in the tier, those without points being silver', async () => {
    expect(await members('silver')).toEqual(['u3', 'u4']);
    expect(await members('gold')).toEqual(['u1']);
    expect(await members('platinum')).toEqual(['u2']);
  });
});
