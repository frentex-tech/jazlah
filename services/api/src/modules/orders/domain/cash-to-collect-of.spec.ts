import { Money } from '@common/money/money';
import { cashToCollectOf } from './cash-to-collect-of';

const base = {
  total: Money.of(7_634),
  wallet: Money.of(1_500),
  walletRestored: Money.zero(),
  codPart: Money.zero(),
};

describe('cashToCollectOf', () => {
  it('is a COD order’s total less the wallet part still held, as before', () => {
    expect(
      cashToCollectOf({
        ...base,
        paymentMethod: 'cod',
        orderType: 'ready_meat',
      }),
    ).toEqual(Money.of(6_134));
    expect(
      cashToCollectOf({
        ...base,
        paymentMethod: 'cod',
        orderType: 'ready_meat',
        walletRestored: Money.of(1_500),
      }),
    ).toEqual(Money.of(7_634));
  });

  it('is an occasion order’s cash part, and nothing for any other card order', () => {
    expect(
      cashToCollectOf({
        ...base,
        paymentMethod: 'card',
        orderType: 'occasion',
        codPart: Money.of(217_875),
      }),
    ).toEqual(Money.of(217_875));
    expect(
      cashToCollectOf({
        ...base,
        paymentMethod: 'card',
        orderType: 'ready_meat',
        codPart: Money.of(5),
      }),
    ).toEqual(Money.zero());
  });

  it('is nothing for a cancelled order, cash part or not', () => {
    expect(
      cashToCollectOf({
        ...base,
        paymentMethod: 'card',
        orderType: 'occasion',
        codPart: Money.of(217_875),
        status: 'cancelled',
      }),
    ).toEqual(Money.zero());
    expect(
      cashToCollectOf({
        ...base,
        paymentMethod: 'cod',
        orderType: 'ready_meat',
        status: 'cancelled',
      }),
    ).toEqual(Money.zero());
  });
});
