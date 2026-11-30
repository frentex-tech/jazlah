import type { ORDER_OVERVIEW_STATUSES } from './order-overview-statuses.constants';

/** A group of the overview's status chart: delivered, preparing, on the way, cancelled. */
export type OrderStatusGroup = keyof typeof ORDER_OVERVIEW_STATUSES.groups;
