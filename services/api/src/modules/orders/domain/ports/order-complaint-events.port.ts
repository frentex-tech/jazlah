import type { OrderTimelineEvent } from '../order-timeline-event.type';

export const ORDER_COMPLAINT_EVENTS = Symbol('ORDER_COMPLAINT_EVENTS');

/**
 * What the order's timeline shows of its complaints: opened, then resolved or rejected.
 * Bound by the complaints module, which owns complaints and imports orders.
 */
export interface OrderComplaintEvents {
  complaintEventsOf(orderId: string): Promise<OrderTimelineEvent[]>;
}
