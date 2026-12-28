import { Money } from '@common/money/money';
import { VAT_IN_GROSS } from '@common/money/vat.constants';
import type { NewOrderLine } from './new-order-line.type';
import type { PricedOrder } from './priced-order.type';

/**
 * The money of an order (FR-CRT-03): subtotal = sum of unit price x quantity; the
 * coupon's discount as checked by the caller (never on the delivery fee, so at most the
 * subtotal); then the loyalty points discount, also checked by the caller (at most what
 * the coupon left); then a reserved animal's deposit and visit-fee credit, prepayments of
 * the same sale (animals.md D3; zero for every other order), together at most what the
 * points left; total = subtotal - discount - points discount - deposit - credit +
 * delivery fee + service fee (an occasion quote's services, zero for every other order);
 * VAT = round half up of (total + deposit + credit) x 15 / 115, the whole sale (D4). The
 * same arithmetic as the priced cart, so the order total equals the total the customer saw.
 */
export function priceOrder(
  lines: readonly NewOrderLine[],
  deliveryFee: Money,
  discount: Money = Money.zero(),
  pointsDiscount: Money = Money.zero(),
  serviceFee: Money = Money.zero(),
  deposit: Money = Money.zero(),
  visitFeeCredit: Money = Money.zero(),
): PricedOrder {
  const subtotal = Money.sum(
    lines.map((line) => line.unitPrice.multiply(line.quantity)),
  );
  if (discount.isLessThan(Money.zero()) || discount.isGreaterThan(subtotal)) {
    throw new RangeError('A discount is from zero to the subtotal');
  }
  const items = subtotal.subtract(discount);
  if (
    pointsDiscount.isLessThan(Money.zero()) ||
    pointsDiscount.isGreaterThan(items)
  ) {
    throw new RangeError(
      'A points discount is from zero to the subtotal after the discount',
    );
  }
  if (serviceFee.isLessThan(Money.zero())) {
    throw new RangeError('A service fee is not negative');
  }
  const goods = items.subtract(pointsDiscount);
  const prepaid = deposit.add(visitFeeCredit);
  if (
    deposit.isLessThan(Money.zero()) ||
    visitFeeCredit.isLessThan(Money.zero()) ||
    prepaid.isGreaterThan(goods)
  ) {
    throw new RangeError(
      'A deposit and a visit-fee credit are not negative and together at most the subtotal',
    );
  }
  const total = goods.subtract(prepaid).add(deliveryFee).add(serviceFee);
  return {
    subtotal,
    discount,
    pointsDiscount,
    deliveryFee,
    serviceFee,
    deposit,
    visitFeeCredit,
    total,
    vat: total
      .add(prepaid)
      .multiplyByFraction(VAT_IN_GROSS.numerator, VAT_IN_GROSS.denominator),
  };
}
