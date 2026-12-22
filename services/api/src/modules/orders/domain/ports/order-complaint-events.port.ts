import type { Order } from '../order.type';
import type { OrderTimelineEvent } from '../order-timeline-event.type';

export const ORDER_COMPLAINT_EVENTS = Symbol('ORDER_COMPLAINT_EVENTS');

/**
 * What the order's timeline shows of its complaints (opened, then resolved or rejected),
 * and the customer detail's `canComplain`. Bound by the complaints module, which owns
 * complaints and their rules and imports orders.
 */
export interface OrderComplaintEvents {
  complaintEventsOf(orderId: string): Promise<OrderTimelineEvent[]>;
  /** Whether its customer may send a complaint about the order now. */
  canComplainAbout(order: Pick<Order, 'id' | 'history'>): Promise<boolean>;
}
