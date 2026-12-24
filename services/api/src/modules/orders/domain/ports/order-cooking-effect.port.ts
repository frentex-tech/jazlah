import type { Order } from '../order.type';
import type { OrderActorType } from '../order-actor-type.type';

export const ORDER_COOKING_EFFECT = Symbol('ORDER_COOKING_EFFECT');

/**
 * What an order's move does to its cooking job (KIT-API-2, contract kitchens.md §3), in
 * the move's transaction and under the order lock, database only: the job is created and
 * auto-assigned when the order is confirmed, follows `preparing`, `picked_up`,
 * `delivered` and `cancelled`, and a move to `ready` by anyone but the kitchen is refused
 * (ORDER_READY_BY_KITCHEN, D-4), which rolls the move back. Bound by the cooking module,
 * which imports orders (so orders cannot import it); kept apart from delivery's
 * `ORDER_TRANSITION_EFFECT`, and run before it so the shipment finds the job's kitchen.
 */
export interface OrderCookingEffect {
  /** `order` as just moved; `actor` who moved it. */
  apply(order: Order, actor: OrderActorType): Promise<void>;
}
