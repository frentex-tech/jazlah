export const ORDER_REFUND_TOTALS = Symbol('ORDER_REFUND_TOTALS');

/**
 * What was refunded of orders (succeeded refunds), for the KPIs and customers' spend net
 * of refunds. Bound by the refunds module, which imports orders (so orders cannot import it).
 */
export interface OrderRefundTotals {
  /** Halalas refunded per order id; an order without a refund is left out. */
  refundedOf(orderIds: readonly string[]): Promise<ReadonlyMap<string, number>>;
}
