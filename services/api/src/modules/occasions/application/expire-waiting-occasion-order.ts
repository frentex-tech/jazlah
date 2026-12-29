import { isPaymentUnderWay } from '../domain/is-payment-under-way';
import type { OccasionRequest } from '../domain/occasion-request.type';
import { OCCASION_ORDER_WAIT_MS } from '../domain/occasion-order-wait-ms.constants';
import type { OccasionAnimalRelease } from '../domain/ports/occasion-animal-release.port';
import type { OccasionNotices } from '../domain/ports/occasion-notices.port';
import type { OccasionOrderDesk } from '../domain/ports/occasion-order-desk.port';
import type { OccasionOrders } from '../domain/ports/occasion-orders.port';
import type { OccasionRequestRepository } from '../domain/ports/occasion-request.repository.port';

/**
 * Expires an `accepted` request whose quote ran out while its order still waits for the
 * first payment (contract §3, §6.1), inside the caller's transaction: the order is locked
 * first, left alone while it is no longer `pending_payment` or one of its payments is
 * `initiated` and under 15 minutes old; otherwise the request expires (a conditional
 * update), its order is cancelled as the system (its carcasses come back through the
 * order-events job), its linked animal goes back (`release`, animals.md C10) and the
 * customer gets `occasion_expired`. The request when this call
 * expired it, else null.
 */
export async function expireWaitingOccasionOrder(
  sources: Readonly<{
    requests: Pick<OccasionRequestRepository, 'expireWithOrderIfDue'>;
    orders: Pick<OccasionOrders, 'lock'>;
    desk: Pick<OccasionOrderDesk, 'cancelUnpaid'>;
    notices: OccasionNotices;
    release: OccasionAnimalRelease;
  }>,
  requestId: string,
  orderId: string,
  now: Date,
): Promise<OccasionRequest | null> {
  const order = await sources.orders.lock(orderId);
  if (
    order.status !== 'pending_payment' ||
    order.payments.some((p) =>
      isPaymentUnderWay(p, now, OCCASION_ORDER_WAIT_MS),
    )
  )
    return null;
  const expired = await sources.requests.expireWithOrderIfDue(requestId, now);
  if (expired === null) return null;
  await sources.desk.cancelUnpaid(orderId);
  await sources.release.release(requestId);
  await sources.notices.expired(expired);
  return expired;
}
