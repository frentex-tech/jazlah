import type { AvailableDaysRequest } from '@modules/scheduling';
import { deliveryRescheduleRequestOf, type Order } from '@modules/orders';
import type { CookingJobItem } from '../domain/cooking-job-item.type';
import { isAdhaOrder } from './is-adha-order';

/**
 * The days request a cooking job's order moves against (contract kitchens.md §5.7), for
 * both the reschedule and its days list, so a listed day passes the move: an Adha order
 * the season's (`deliveryRescheduleRequestOf`) with the job's cooked lines, so a day
 * without cooking is COOKING_NOT_ALLOWED as at checkout (QA F-1); any other checkout's
 * for its one type.
 */
export function cookingRescheduleRequestOf(
  order: Order,
  items: readonly Pick<CookingJobItem, 'orderItemId'>[],
): AvailableDaysRequest {
  if (isAdhaOrder(order)) {
    const request = deliveryRescheduleRequestOf(order);
    return {
      ...request,
      adha: {
        carcasses: request.adha?.carcasses ?? order.carcasses,
        // Cuts stay unchecked on a reschedule, as the order's own move.
        lines: items.map((item) => ({
          lineId: item.orderItemId,
          cuttingStyleId: null,
          cooked: true,
        })),
        rescheduling: true,
      },
    };
  }
  return {
    vendorId: order.vendorId,
    method: 'delivery',
    // A cooking order has one type (D-2); `mixed` is not reachable from kitchens.
    orderTypes: order.orderType === 'mixed' ? ['cooked'] : [order.orderType],
  };
}
