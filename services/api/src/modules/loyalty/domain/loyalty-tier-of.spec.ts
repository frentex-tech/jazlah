import { loyaltyTierOf } from './loyalty-tier-of';

const settings = { goldTierPoints: 5_000, platinumTierPoints: 15_000 };

describe('loyaltyTierOf', () => {
  it.each([
    [0, { current: 'silver', nextTier: 'gold', pointsToNext: 5_000 }],
    [4_999, { current: 'silver', nextTier: 'gold', pointsToNext: 1 }],
    [5_000, { current: 'gold', nextTier: 'platinum', pointsToNext: 10_000 }],
    [14_999, { current: 'gold', nextTier: 'platinum', pointsToNext: 1 }],
    [15_000, { current: 'platinum', nextTier: null, pointsToNext: null }],
    [99_999, { current: 'platinum', nextTier: null, pointsToNext: null }],
  ])('%i earned points', (earned, expected) => {
    expect(loyaltyTierOf(earned, settings)).toEqual(expected);
  });

  it('counts points taken back as not earned', () => {
    expect(loyaltyTierOf(-20, settings)).toEqual({
      current: 'silver',
      nextTier: 'gold',
      pointsToNext: 5_020,
    });
  });
});
