import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AvailableDaysRequest } from '@modules/scheduling';
import type { Order } from '../domain/order.type';

/**
 * The days request a reschedule is checked against; ORDER_NOT_RESCHEDULABLE unless a
 * ready or failed delivery. An Adha order (#131) asks the season for its carcasses, its
 * lines' cuts and cooking unchecked and `lastBookingDate` not applying; a mixed order
 * never holds Adha (Adha carts are isolated).
 */
export function rescheduleDaysRequestOf(order: Order): AvailableDaysRequest {
  if (
    order.fulfilment !== 'delivery' ||
    !['ready', 'delivery_failed'].includes(order.status)
  )
    throw new AppError(ErrorCode.ORDER_NOT_RESCHEDULABLE, {
      details: { status: order.status, fulfilment: order.fulfilment },
    });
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
