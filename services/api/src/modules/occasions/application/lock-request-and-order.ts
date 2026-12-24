import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { OccasionOrderState } from '../domain/occasion-order-state.type';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionOrders } from '../domain/ports/occasion-orders.port';
import type { OccasionRequestRepository } from '../domain/ports/occasion-request.repository.port';

/**
 * Locks a request read just before, in the one lock order every occasion write and the
 * payment capture keep: its order first (when it has one), then the request (then a
 * payment). Null when the request is gone. TRANSACTION_CONFLICT when the request's order
 * changed between the read and its lock (a first payment made it meanwhile): the order
 * locked would be the wrong one.
 */
export async function lockRequestAndOrder(
  sources: Readonly<{
    requests: Pick<OccasionRequestRepository, 'lockForWrite'>;
    orders: Pick<OccasionOrders, 'lock'>;
  }>,
  found: Pick<OccasionRequest, 'id' | 'orderId'>,
): Promise<Readonly<{
  request: OccasionRequest;
  order: OccasionOrderState | null;
}> | null> {
  const order =
    found.orderId === null ? null : await sources.orders.lock(found.orderId);
  const request = await sources.requests.lockForWrite(found.id);
  if (request === null) return null;
  if (request.orderId !== found.orderId)
    throw new AppError(ErrorCode.TRANSACTION_CONFLICT);
  return { request, order };
}
