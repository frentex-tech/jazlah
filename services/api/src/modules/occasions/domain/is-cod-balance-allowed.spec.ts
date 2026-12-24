import { Money } from '@common/money/money';
import { isCodBalanceAllowed } from './is-cod-balance-allowed';

describe('isCodBalanceAllowed', () => {
  const balance = Money.of(217_875);
  it('needs cash for occasions on, and the balance at most the cap', () => {
    expect(
      isCodBalanceAllowed({ codForOccasions: true, codMax: null }, balance),
    ).toBe(true);
    expect(
      isCodBalanceAllowed(
        { codForOccasions: true, codMax: Money.of(217_875) },
        balance,
      ),
    ).toBe(true);
    expect(
      isCodBalanceAllowed(
        { codForOccasions: true, codMax: Money.of(217_874) },
        balance,
      ),
    ).toBe(false);
    expect(
      isCodBalanceAllowed({ codForOccasions: false, codMax: null }, balance),
    ).toBe(false);
  });
});
