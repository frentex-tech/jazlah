import type { AvailableDaysRequest } from '@modules/scheduling';
import { deliveryRescheduleRequestOf, type Order } from '@modules/orders';
import { isAdhaOrder } from './is-adha-order';

/**
 * The days request a cooking job's order moves against (contract kitchens.md §5.7), for
 * both the reschedule and its days list, so a listed day passes the move: an Adha order
 * the season's (`deliveryRescheduleRequestOf`), any other checkout's for its one type.
 */
export function cookingRescheduleRequestOf(order: Order): AvailableDaysRequest {
  if (isAdhaOrder(order)) return deliveryRescheduleRequestOf(order);
  return {
    vendorId: order.vendorId,
    method: 'delivery',
    // A cooking order has one type (D-2); `mixed` is not reachable from kitchens.
    orderTypes: order.orderType === 'mixed' ? ['cooked'] : [order.orderType],
  };
}
