import type { OrderTimelineEntry } from './order-timeline-entry.type';

/**
 * A timeline entry another module reports about an order; names are looked up by the
 * orders module, unless the module gives one (a kitchen's own step: the kitchen).
 */
export type OrderTimelineEvent = Omit<OrderTimelineEntry, 'actorName'> &
  Readonly<{ actorName?: string | null }>;
