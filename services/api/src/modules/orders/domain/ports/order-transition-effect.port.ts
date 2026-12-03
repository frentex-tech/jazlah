import type { Order } from '../order.type';

export const ORDER_TRANSITION_EFFECT = Symbol('ORDER_TRANSITION_EFFECT');

/** Database-only effects that must commit with the status. Called under the order lock. */
export interface OrderTransitionEffect {
  apply(order: Order): Promise<void>;
}
