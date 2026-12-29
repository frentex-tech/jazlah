import type { ORDER_SOURCES } from './order-sources.constants';

/** Where an order came from: the cart, an occasion request or a reserved animal. */
export type OrderSource = (typeof ORDER_SOURCES)[number];
