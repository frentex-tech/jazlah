import { pointsDueToExpire } from './points-due-to-expire';

describe('pointsDueToExpire', () => {
  it('expires what was not spent', () => {
    expect(
      pointsDueToExpire({ expiringCredits: 100, spent: 30, expired: 0 }),
    ).toBe(70);
  });

  it('counts what already expired', () => {
    expect(
      pointsDueToExpire({ expiringCredits: 100, spent: 30, expired: 70 }),
    ).toBe(0);
  });

  it('is never negative when more was spent than expires', () => {
    expect(
      pointsDueToExpire({ expiringCredits: 100, spent: 250, expired: 0 }),
    ).toBe(0);
    expect(
      pointsDueToExpire({ expiringCredits: 100, spent: 250, expired: 10 }),
    ).toBe(0);
  });

  it('is zero with nothing expiring', () => {
    expect(
      pointsDueToExpire({ expiringCredits: 0, spent: 0, expired: 0 }),
    ).toBe(0);
  });
});
