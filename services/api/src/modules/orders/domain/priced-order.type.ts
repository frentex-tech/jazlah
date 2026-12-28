import type { Money } from '@common/money/money';

/** The money of an order: all in halalas, VAT included. */
export type PricedOrder = Readonly<{
  subtotal: Money;
  discount: Money;
  /** The loyalty points redeemed, as money; zero for none. */
  pointsDiscount: Money;
  deliveryFee: Money;
  /** An occasion quote's services; zero for every other order. */
  serviceFee: Money;
  /** A reserved animal's deposit, already paid (animals.md D3); zero for every other order. */
  deposit: Money;
  /** A reserved animal's visit-fee credit (animals.md D3); zero for every other order. */
  visitFeeCredit: Money;
  /** subtotal - discount - points discount - deposit - visit-fee credit + delivery fee + service fee. */
  total: Money;
  /** The VAT inside the whole sale: total + deposit + visit-fee credit (animals.md D4). */
  vat: Money;
}>;
