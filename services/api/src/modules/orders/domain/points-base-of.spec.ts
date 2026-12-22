import { Money } from '@common/money/money';
import { pointsBaseOf } from './points-base-of';

describe('pointsBaseOf', () => {
  it('earns on the subtotal after the coupon and points discounts, without the delivery fee (QA7 J-2)', () => {
    // 62.00 of items + 15.00 delivery, 5.00 coupon, 6.00 of points.
    const order = {
      subtotal: Money.of(6_200),
      deliveryFee: Money.of(1_500),
      total: Money.of(6_600),
      discount: Money.of(500),
      pointsDiscount: Money.of(600),
    };
    expect(pointsBaseOf(order).halalas).toBe(5_100);
  });
});
