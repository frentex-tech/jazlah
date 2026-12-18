import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { NotificationTarget } from './notification-target.type';
/**
 * The target of a stored notification. The `notifications_one_target_check` constraint keeps exactly
 * one of the two ids set, so the throw only fires if that constraint is ever dropped.
 */
export function notificationTargetOf(
  orderId: string | null,
  charitySacrificeId: string | null,
): NotificationTarget {
  if (orderId !== null) return { route: 'order', id: orderId };
  if (charitySacrificeId !== null)
    return { route: 'charity', id: charitySacrificeId };
  throw new AppError(ErrorCode.INTERNAL_ERROR);
}
