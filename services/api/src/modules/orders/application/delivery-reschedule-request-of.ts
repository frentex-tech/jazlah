import type { AvailableDaysRequest } from '@modules/scheduling';
import type { Order } from '../domain/order.type';

/**
 * The days request an order's delivery moves against, whatever its status. An Adha order
 * (#131) asks the season for its carcasses and its lines' cuts and cooking, so a day that
 * checkout refuses the order is refused here too (final QA ADH-F3, F-1), with
 * `lastBookingDate` not applying; a mixed order never holds Adha (Adha carts are isolated,
 * so every line of an Adha order is an Adha line).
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
            lines: order.items.map((item) => ({
              lineId: item.id,
              cuttingStyleId: item.names.cutting?.id ?? null,
              cooked: item.names.cook !== null,
            })),
            rescheduling: true,
          },
        }
      : {}),
  };
}
