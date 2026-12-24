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
  /** subtotal - discount - points discount + delivery fee + service fee. */
  total: Money;
  /** The VAT inside the total. */
  vat: Money;
}>;
