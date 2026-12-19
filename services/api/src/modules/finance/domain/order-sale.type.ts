import type { Money } from '@common/money/money';

/** What finance needs of an order to record its sale or a refund of it. */
export type OrderSale = Readonly<{
  orderId: string;
  orderNumber: string;
  vendorId: string;
  /** The order's status now (orders' ORDER_STATUSES). */
  status: string;
  /** The rate the order was placed with, in basis points. */
  commissionBasisPoints: number;
  /**
   * The items the store sold, VAT included: the subtotal minus a discount the store
   * funds (a coupon limited to stores). Platform coupons, points and the delivery fee
   * are Jazlah's.
   */
  itemsGross: Money;
}>;
