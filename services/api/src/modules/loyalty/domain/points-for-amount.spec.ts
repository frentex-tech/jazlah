import { Money } from '@common/money/money';
import { pointsForAmount } from './points-for-amount';

describe('pointsForAmount', () => {
  it('earns per riyal, rounded down', () => {
    expect(pointsForAmount(Money.of(19_999), 1)).toBe(199);
    expect(pointsForAmount(Money.of(10_000), 3)).toBe(300);
  });

  it('earns nothing below a riyal or at rate 0', () => {
    expect(pointsForAmount(Money.of(99), 1)).toBe(0);
    expect(pointsForAmount(Money.of(10_000), 0)).toBe(0);
    expect(pointsForAmount(Money.zero(), 1)).toBe(0);
  });
});
