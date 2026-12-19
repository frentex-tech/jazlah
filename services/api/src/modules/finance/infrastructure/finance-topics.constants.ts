/**
 * The outbox topics finance reads: orders writes `finance.order-sales` when an order is
 * delivered or collected (`{ orderId }`); refunds writes `finance.order-refunds` when a
 * refund succeeds (`{ refundId, orderId, amountHalalas, reason }`).
 */
export const FINANCE_TOPICS = {
  orderSales: 'finance.order-sales',
  orderRefunds: 'finance.order-refunds',
} as const;
