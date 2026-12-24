import type { AvailableDaysRequest } from '@modules/scheduling';
import type { Order } from '../domain/order.type';

/**
 * The days request an order's delivery moves against, whatever its status. An Adha order
 * (#131) asks the season for its carcasses, its lines' cuts and cooking unchecked and
 * `lastBookingDate` not applying; a mixed order never holds Adha (Adha carts are isolated).
 */
export function deliveryRescheduleRequestOf(
  order: Order,
): AvailableDaysRequest {
  return {
    vendorId: order.vendorId,
    method: 'delivery',
    orderTypes:
      order.orderType === 'mixed'
        ? ['ready_meat', 'carcass', 'cooked', 'occasion']
        : [order.orderType],
    ...(order.orderType === 'adha'
      ? {
          adha: {
            carcasses: order.carcasses,
            lines: [],
            rescheduling: true,
          },
        }
      : {}),
  };
}
