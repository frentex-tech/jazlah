import { Money } from '@common/money/money';
import { splitRefund } from './split-refund';

const refundable = {
  total: Money.of(10_000),
  card: Money.of(7_000),
  cardPaymentId: 'p',
};

describe('splitRefund', () => {
  it('sends the card what it takes and the rest to the wallet', () => {
    expect(splitRefund(Money.of(10_000), refundable, 'card')).toEqual({
      card: Money.of(7_000),
      wallet: Money.of(3_000),
    });
  });

  it('sends a partial refund to the card alone when it fits', () => {
    expect(splitRefund(Money.of(1), refundable, 'card')).toEqual({
      card: Money.of(1),
      wallet: Money.zero(),
    });
  });

  it('sends everything to the wallet when asked, or when no card can take it', () => {
    expect(splitRefund(Money.of(5_000), refundable, 'wallet')).toEqual({
      card: Money.zero(),
      wallet: Money.of(5_000),
    });
    expect(
      splitRefund(
        Money.of(5_000),
        { ...refundable, card: Money.zero() },
        'card',
      ),
    ).toEqual({ card: Money.zero(), wallet: Money.of(5_000) });
  });
});
