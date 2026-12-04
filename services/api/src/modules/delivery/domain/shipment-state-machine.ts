import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { ShipmentStatus } from './shipment-status.type';

/** Manual moves are adjacent; a retry after failure keeps the order's retry rules. */
export function assertShipmentTransition(
  from: ShipmentStatus,
  to: ShipmentStatus,
  admin: boolean,
): void {
  if (from === to) return;
  const allowed =
    (from === 'created' && (to === 'assigned' || to === 'cancelled')) ||
    (from === 'assigned' && (to === 'picked_up' || to === 'cancelled')) ||
    (from === 'picked_up' && to === 'in_transit') ||
    (from === 'in_transit' && (to === 'delivered' || to === 'failed')) ||
    (admin &&
      from === 'failed' &&
      (to === 'in_transit' || to === 'returned' || to === 'cancelled'));
  if (!allowed)
    throw new AppError(ErrorCode.CONFLICT, { details: { from, to } });
}
