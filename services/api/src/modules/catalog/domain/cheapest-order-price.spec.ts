import { Money } from '@common/money/money';
import { cheapestOrderPrice } from './cheapest-order-price';

describe('cheapestOrderPrice', () => {
  it('adds the cheapest cutting extra, since a cutting is required', () => {
    expect(
      cheapestOrderPrice(Money.of(14_500), [Money.of(2_000), Money.of(1_000)])
        ?.halalas,
    ).toBe(15_500);
  });

  it('is the size price when a cutting is free or none is offered', () => {
    expect(
      cheapestOrderPrice(Money.of(6_200), [Money.zero(), Money.of(1)])?.halalas,
    ).toBe(6_200);
    expect(cheapestOrderPrice(Money.of(6_200), [])?.halalas).toBe(6_200);
  });

  it('adds a one-halala extra exactly', () => {
    expect(cheapestOrderPrice(Money.of(1), [Money.of(1)])?.halalas).toBe(2);
  });

  it('is null without a size', () => {
    expect(cheapestOrderPrice(null, [Money.of(1_000)])).toBeNull();
  });
});
