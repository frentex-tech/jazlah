/**
 * The outbox topics finance reads: orders writes `finance.order-sales` when an order is
 * delivered or collected (`{ orderId }`); refunds writes `finance.order-refunds` when a
 * refund succeeds (`{ refundId, orderId, amountHalalas, reason }`); visits writes
 * `finance.visit-earnings` when a visit fee, a visit fee credited to an order, or an
 * animal deposit becomes the store's (VisitEarningPayload, from the finance index).
 */
export const FINANCE_TOPICS = {
  orderSales: 'finance.order-sales',
  orderRefunds: 'finance.order-refunds',
  visitEarnings: 'finance.visit-earnings',
} as const;
