import type { OrderTimelineEntry } from './order-timeline-entry.type';

/** A timeline entry another module reports about an order; names are looked up by the orders module. */
export type OrderTimelineEvent = Omit<OrderTimelineEntry, 'actorName'>;
