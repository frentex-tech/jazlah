import type { Order } from './order.type';
import { orderTransitionRuleFor } from './order-state-machine';

/** Whether this actor may cancel the order with a refund now: a customer before preparing, an admin until delivery. */
export function canCancelWithRefund(
  order: Pick<Order, 'status' | 'fulfilment'>,
  actor: 'customer' | 'admin',
): boolean {
  return (
    orderTransitionRuleFor(
      order.status,
      'cancelled',
      order.fulfilment,
      actor,
      true,
    ) !== null
  );
}
