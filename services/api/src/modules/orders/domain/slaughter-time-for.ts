import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Order } from './order.type';
import type { OrderStatus } from './order-status.type';

/** The generic transition path enforces the same invariant as the named action. */
export function slaughterTimeFor(
  order: Order,
  to: OrderStatus,
  supplied: Date | undefined,
  now: Date,
): Date | undefined {
  if (
    supplied !== undefined &&
    (to !== 'preparing' ||
      !Number.isFinite(supplied.getTime()) ||
      supplied.getTime() > now.getTime())
  )
    throw new AppError(ErrorCode.SLAUGHTER_TIME_INVALID);
  const at = supplied ?? order.slaughteredAt ?? undefined;
  if (
    to === 'preparing' &&
    (order.carcasses > 0 ||
      order.orderType === 'carcass' ||
      order.orderType === 'adha') &&
    at === undefined
  )
    throw new AppError(ErrorCode.SLAUGHTER_TIME_REQUIRED);
  return to === 'preparing' ? at : undefined;
}
