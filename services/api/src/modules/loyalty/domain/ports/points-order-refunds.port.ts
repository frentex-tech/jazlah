import type { OrderRefundShare } from '../order-refund-share.type';

export const POINTS_ORDER_REFUNDS = Symbol('POINTS_ORDER_REFUNDS');

/** What of an order was refunded (the orders module and its refund totals). */
export interface PointsOrderRefunds {
  shareOf(orderId: string): Promise<OrderRefundShare>;
}
