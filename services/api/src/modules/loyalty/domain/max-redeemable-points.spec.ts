import { Money } from '@common/money/money';
import { maxRedeemablePoints } from './max-redeemable-points';

describe('maxRedeemablePoints', () => {
  it('allows points worth up to the percent of the items', () => {
    expect(
      maxRedeemablePoints(Money.of(10_000), {
        maxRedeemPercent: 50,
        halalasPerPoint: 1,
      }),
    ).toBe(5_000);
  });

  it('rounds the cap and the points down', () => {
    expect(
      maxRedeemablePoints(Money.of(10_001), {
        maxRedeemPercent: 50,
        halalasPerPoint: 3,
      }),
    ).toBe(1_666);
  });

  it('allows none on zero items or a zero percent', () => {
    expect(
      maxRedeemablePoints(Money.zero(), {
        maxRedeemPercent: 50,
        halalasPerPoint: 1,
      }),
    ).toBe(0);
    expect(
      maxRedeemablePoints(Money.of(10_000), {
        maxRedeemPercent: 0,
        halalasPerPoint: 1,
      }),
    ).toBe(0);
  });
});
