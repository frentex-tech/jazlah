import type { OrderTimelineEvent } from '../order-timeline-event.type';

export const ORDER_COOKING_EVENTS = Symbol('ORDER_COOKING_EVENTS');

/**
 * What the order's admin timeline shows of its cooking job (contract kitchens.md §5.6):
 * a kitchen assigned (each time), the meat sent, and the kitchen's steps. Bound by the
 * cooking module.
 */
export interface OrderCookingEvents {
  cookingEventsOf(orderId: string): Promise<OrderTimelineEvent[]>;
}
