import type { Order } from '../order.type';
import type { OrderRefund } from '../order-refund.type';
import type { OrderRefundable } from '../order-refundable.type';

export const ORDER_CANCELLATIONS = Symbol('ORDER_CANCELLATIONS');

/**
 * What the order detail shows of cancelling and refunds. Bound by the refunds module,
 * which imports orders (so orders cannot import it).
 */
export interface OrderCancellations {
  /**
   * Whether this actor's cancel-with-refund route would take it now: `canCancelWithRefund`
   * (a customer before preparing, an admin until delivery) while `features.cancellation` is on.
   */
  canCancel(order: Order, actor: 'customer' | 'admin'): Promise<boolean>;
  /** Its refunds, oldest first. */
  refundsOf(orderId: string): Promise<OrderRefund[]>;
  /** What can still be refunded of it now. */
  refundableOf(order: Order): Promise<OrderRefundable>;
  /** The ids of these orders with something still refundable now. */
  refundPendingAmong(orders: readonly Order[]): Promise<string[]>;
}
