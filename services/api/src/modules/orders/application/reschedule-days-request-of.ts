import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AvailableDaysRequest } from '@modules/scheduling';
import type { Order } from '../domain/order.type';
import { deliveryRescheduleRequestOf } from './delivery-reschedule-request-of';

/**
 * The days request a reschedule is checked against (`deliveryRescheduleRequestOf`);
 * ORDER_NOT_RESCHEDULABLE unless a ready or failed delivery.
 */
export function rescheduleDaysRequestOf(order: Order): AvailableDaysRequest {
  if (
    order.fulfilment !== 'delivery' ||
    !['ready', 'delivery_failed'].includes(order.status)
  )
    throw new AppError(ErrorCode.ORDER_NOT_RESCHEDULABLE, {
      details: { status: order.status, fulfilment: order.fulfilment },
    });
  return deliveryRescheduleRequestOf(order);
}
