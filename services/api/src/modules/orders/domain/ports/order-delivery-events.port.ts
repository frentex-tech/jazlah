import type { OrderTimelineEvent } from '../order-timeline-event.type';

export const ORDER_DELIVERY_EVENTS = Symbol('ORDER_DELIVERY_EVENTS');

/**
 * What the order's timeline shows of its deliveries: a courier assigned, a delivery
 * rescheduled. Bound by the delivery module, which owns shipments and imports orders.
 */
export interface OrderDeliveryEvents {
  deliveryEventsOf(orderId: string): Promise<OrderTimelineEvent[]>;
}
