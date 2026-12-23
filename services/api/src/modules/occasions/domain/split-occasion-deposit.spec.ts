import { Money } from '@common/money/money';
import { splitOccasionDeposit } from './split-occasion-deposit';

describe('splitOccasionDeposit', () => {
  it.each([
    [302_500, 30, 90_750, 211_750],
    [998_567, 30, 299_570, 698_997],
    [288_000, 25, 72_000, 216_000],
    [1, 50, 1, 0],
    [3, 50, 2, 1],
    [302_500, 100, 302_500, 0],
  ])('splits %i at %i%%', (total, pct, deposit, balance) => {
    expect(splitOccasionDeposit(Money.of(total), pct)).toEqual({
      deposit: Money.of(deposit),
      balance: Money.of(balance),
    });
  });
});
