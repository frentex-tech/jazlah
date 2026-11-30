import type { OrderStatus } from './order-status.type';

/**
 * How the dashboard overview reads order statuses (issue #365):
 * - `uncounted`: an unpaid `pending_payment` order is an open checkout, not an order yet;
 *   it is left out of every count, sum and group.
 * - `noRevenue`: counted as an order, but not as sales (revenue, average, top vendors).
 * - `groups`: the four groups of the "today's orders by status" chart; every other status
 *   is in exactly one (the overview's unit test proves it).
 */
export const ORDER_OVERVIEW_STATUSES = {
  uncounted: ['pending_payment'],
  noRevenue: ['cancelled', 'returned'],
  groups: {
    delivered: ['delivered', 'collected'],
    preparing: ['new', 'confirmed', 'preparing', 'ready'],
    onTheWay: ['picked_up', 'out_for_delivery', 'delivery_failed'],
    cancelled: ['cancelled', 'returned'],
  },
} as const satisfies {
  uncounted: readonly OrderStatus[];
  noRevenue: readonly OrderStatus[];
  groups: Record<string, readonly OrderStatus[]>;
};
