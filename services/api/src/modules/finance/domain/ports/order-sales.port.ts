import type { OrderSale } from '../order-sale.type';

export const ORDER_SALES = Symbol('ORDER_SALES');

/** What finance reads of an order (orders' and coupons' exports). */
export interface OrderSales {
  /** The order's sale facts; null for an unknown order. */
  saleOf(orderId: string): Promise<OrderSale | null>;
}
