import type { KITCHEN_STATUSES } from './kitchen-statuses.constants';

/** One of KITCHEN_STATUSES. */
export type KitchenStatus = (typeof KITCHEN_STATUSES)[number];
