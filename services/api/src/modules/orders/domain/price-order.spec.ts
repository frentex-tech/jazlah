import { Money } from '@common/money/money';
import type { NewOrderLine } from './new-order-line.type';
import { priceOrder } from './price-order';

function line(unitHalalas: number, quantity: number): NewOrderLine {
  return {
    productId: 'p',
    sizeId: 's',
    quantity,
    unitPrice: Money.of(unitHalalas),
    packaging: null,
    notes: null,
    cookDishId: null,
    imageUrl: null,
    names: {
      name: { ar: 'x', en: 'x' },
      size: { id: 's', approxWeightGrams: 1000, tag: null },
      cutting: null,
      exclusions: [],
      cook: null,
      dish: null,
    },
  };
}

describe('priceOrder', () => {
  it('sums the lines, adds the delivery fee, and takes the VAT out of the total', () => {
    const priced = priceOrder(
      [line(97_000, 2), line(1_050, 1)],
      Money.of(2_500),
    );

    expect(priced.subtotal.halalas).toBe(195_050);
    expect(priced.discount.halalas).toBe(0);
    expect(priced.total.halalas).toBe(197_550);
    // 197550 x 15 / 115 = 25767.39..., rounded half up
    expect(priced.vat.halalas).toBe(25_767);
  });

  it('rounds the VAT to the nearest halala, half up', () => {
    // 10 x 15 / 115 = 1.30 -> 1; 12 x 15 / 115 = 1.565 -> 2 (up)
    expect(priceOrder([line(10, 1)], Money.zero()).vat.halalas).toBe(1);
    expect(priceOrder([line(12, 1)], Money.zero()).vat.halalas).toBe(2);
    // 115 x 15 / 115 = 15 exactly
    expect(priceOrder([line(115, 1)], Money.zero()).vat.halalas).toBe(15);
  });

  it('is zero for one halala of nothing and keeps one halala exact', () => {
    expect(priceOrder([line(1, 1)], Money.zero()).total.halalas).toBe(1);
    expect(priceOrder([line(1, 1)], Money.zero()).vat.halalas).toBe(0);
  });

  it('charges no delivery fee for pickup (a zero fee)', () => {
    expect(priceOrder([line(5_000, 3)], Money.zero()).total.halalas).toBe(
      15_000,
    );
  });

  it('takes the discount off the subtotal, never the delivery fee, and works the VAT out on the rest', () => {
    const priced = priceOrder(
      [line(20_000, 1)],
      Money.of(2_500),
      Money.of(2_000),
    );

    expect(priced.subtotal.halalas).toBe(20_000);
    expect(priced.discount.halalas).toBe(2_000);
    expect(priced.total.halalas).toBe(20_500);
    // 20500 x 15 / 115 = 2673.9... -> 2674
    expect(priced.vat.halalas).toBe(2_674);
  });

  it('refuses a discount above the subtotal or below zero', () => {
    expect(() =>
      priceOrder([line(100, 1)], Money.zero(), Money.of(101)),
    ).toThrow(RangeError);
    expect(() =>
      priceOrder([line(100, 1)], Money.zero(), Money.of(-1)),
    ).toThrow(RangeError);
  });

  it('takes the points discount after the coupon, never from the delivery fee', () => {
    const priced = priceOrder(
      [line(10_000, 1)],
      Money.of(2_500),
      Money.of(1_000),
      Money.of(4_500),
    );

    expect(priced.pointsDiscount.halalas).toBe(4_500);
    expect(priced.total.halalas).toBe(7_000);
    expect(() =>
      priceOrder(
        [line(10_000, 1)],
        Money.of(2_500),
        Money.of(1_000),
        Money.of(9_001),
      ),
    ).toThrow(RangeError);
  });

  it('adds a service fee to the total and the VAT, zero by default', () => {
    expect(
      priceOrder([line(10_000, 1)], Money.of(2_500)).serviceFee.halalas,
    ).toBe(0);
    const priced = priceOrder(
      [line(150_000, 2)],
      Money.of(5_000),
      Money.zero(),
      Money.zero(),
      Money.of(49_567),
    );

    expect(priced.serviceFee.halalas).toBe(49_567);
    expect(priced.total.halalas).toBe(354_567);
    // 354567 x 15 / 115 = 46247.86... -> 46248
    expect(priced.vat.halalas).toBe(46_248);
  });

  it('refuses a negative service fee', () => {
    expect(() =>
      priceOrder(
        [line(100, 1)],
        Money.zero(),
        Money.zero(),
        Money.zero(),
        Money.of(-1),
      ),
    ).toThrow(RangeError);
  });

  describe('with a reserved animal’s deposit and visit-fee credit (animals.md D3, D4)', () => {
    const animal = (
      deposit: number,
      credit: number,
      unit = 211_500,
      delivery = 2_500,
    ) =>
      priceOrder(
        [line(unit, 1)],
        Money.of(delivery),
        Money.zero(),
        Money.zero(),
        Money.zero(),
        Money.of(deposit),
        Money.of(credit),
      );

    it('is the plain order with both zero (the default)', () => {
      const priced = animal(0, 0);
      expect(priced.deposit.halalas).toBe(0);
      expect(priced.visitFeeCredit.halalas).toBe(0);
      expect(priced.total.halalas).toBe(214_000);
      expect(priced.vat.halalas).toBe(
        priceOrder([line(211_500, 1)], Money.of(2_500)).vat.halalas,
      );
      expect(priceOrder([line(1, 1)], Money.zero()).deposit.halalas).toBe(0);
    });

    it('takes one halala of deposit or credit off the total, not off the VAT', () => {
      expect(animal(1, 0).total.halalas).toBe(213_999);
      expect(animal(0, 1).total.halalas).toBe(213_999);
      // round(214000 x 15 / 115) = 27913.04... on the whole sale either way
      expect(animal(1, 0).vat.halalas).toBe(27_913);
      expect(animal(0, 1).vat.halalas).toBe(27_913);
    });

    it('prices the §4.3 worked example: 159,000 paid now, VAT 27,913 on the whole sale', () => {
      const priced = animal(50_000, 5_000);
      expect(priced.subtotal.halalas).toBe(211_500);
      expect(priced.deliveryFee.halalas).toBe(2_500);
      expect(priced.deposit.halalas).toBe(50_000);
      expect(priced.visitFeeCredit.halalas).toBe(5_000);
      expect(priced.total.halalas).toBe(159_000);
      expect(priced.vat.halalas).toBe(27_913);
    });

    it('allows deposit + credit equal to the subtotal (a total of the delivery fee alone)', () => {
      expect(animal(200_000, 11_500).total.halalas).toBe(2_500);
      expect(animal(211_500, 0, 211_500, 0).total.halalas).toBe(0);
    });

    it('refuses deposit + credit over the subtotal, or a negative one', () => {
      expect(() => animal(200_000, 11_501)).toThrow(RangeError);
      expect(() => animal(-1, 0)).toThrow(RangeError);
      expect(() => animal(0, -1)).toThrow(RangeError);
    });
  });
});
