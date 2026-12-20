import { loyaltyTierOf } from './loyalty-tier-of';

const settings = { goldTierPoints: 5_000, platinumTierPoints: 15_000 };

describe('loyaltyTierOf', () => {
  it.each([
    [
      0,
      {
        current: 'silver',
        nextTier: 'gold',
        pointsToNext: 5_000,
        earnedPoints12m: 0,
        nextThreshold: 5_000,
      },
    ],
    [
      4_999,
      {
        current: 'silver',
        nextTier: 'gold',
        pointsToNext: 1,
        earnedPoints12m: 4_999,
        nextThreshold: 5_000,
      },
    ],
    [
      5_000,
      {
        current: 'gold',
        nextTier: 'platinum',
        pointsToNext: 10_000,
        earnedPoints12m: 5_000,
        nextThreshold: 15_000,
      },
    ],
    [
      14_999,
      {
        current: 'gold',
        nextTier: 'platinum',
        pointsToNext: 1,
        earnedPoints12m: 14_999,
        nextThreshold: 15_000,
      },
    ],
    [
      15_000,
      {
        current: 'platinum',
        nextTier: null,
        pointsToNext: null,
        earnedPoints12m: 15_000,
        nextThreshold: null,
      },
    ],
    [
      99_999,
      {
        current: 'platinum',
        nextTier: null,
        pointsToNext: null,
        earnedPoints12m: 99_999,
        nextThreshold: null,
      },
    ],
  ])('%i earned points', (earned, expected) => {
    expect(loyaltyTierOf(earned, settings)).toEqual(expected);
  });

  it('counts points taken back as not earned', () => {
    expect(loyaltyTierOf(-20, settings)).toEqual({
      current: 'silver',
      nextTier: 'gold',
      pointsToNext: 5_020,
      earnedPoints12m: 0,
      nextThreshold: 5_000,
    });
  });
});
