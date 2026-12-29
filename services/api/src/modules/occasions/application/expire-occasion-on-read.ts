import type { TransactionRunner } from '@infra/database/transaction-runner';
import { isQuoteExpired } from '../domain/is-quote-expired';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionAnimalRelease } from '../domain/ports/occasion-animal-release.port';
import type { OccasionNotices } from '../domain/ports/occasion-notices.port';
import type { OccasionOrderDesk } from '../domain/ports/occasion-order-desk.port';
import type { OccasionOrders } from '../domain/ports/occasion-orders.port';
import type { OccasionRequestRepository } from '../domain/ports/occasion-request.repository.port';
import { expireWaitingOccasionOrder } from './expire-waiting-occasion-order';

/**
 * The expiry on read (the manager's addition): a read request that is due to expire
 * (`isQuoteExpired`) and that the job has not reached yet is expired first, by the same
 * conditional update as the job, with its `expired` timeline row and the
 * `occasion_expired` notification in one transaction; only the call that expired it
 * notifies; its linked animal goes back with it (`release`, animals.md C10). With `orders` and `desk` (the customer's and the admin's detail), an
 * `accepted` request whose order still waits is expired as the job does it
 * (`expireWaitingOccasionOrder`). Answers the request as it is now. Used by every customer
 * and admin read and by accept-quote.
 */
export async function expireOccasionOnRead(
  sources: Readonly<{
    requests: Pick<
      OccasionRequestRepository,
      'expireIfDue' | 'findForAdmin' | 'expireWithOrderIfDue'
    >;
    notices: OccasionNotices;
    release: OccasionAnimalRelease;
    transactions: Pick<TransactionRunner, 'run'>;
    orders?: Pick<OccasionOrders, 'lock'>;
    desk?: Pick<OccasionOrderDesk, 'cancelUnpaid'>;
  }>,
  request: OccasionRequest,
  now: Date,
): Promise<OccasionRequest> {
  const { orders, desk, requests, notices, release } = sources;
  const { orderId } = request;
  if (
    orderId !== null &&
    orders !== undefined &&
    desk !== undefined &&
    request.status === 'accepted' &&
    request.quoteExpiresAt !== null &&
    now.getTime() >= request.quoteExpiresAt.getTime()
  ) {
    const expired = await sources.transactions.run(() =>
      expireWaitingOccasionOrder(
        { requests, orders, desk, notices, release },
        request.id,
        orderId,
        now,
      ),
    );
    return expired ?? (await requests.findForAdmin(request.id)) ?? request;
  }
  if (!isQuoteExpired(request, now)) return request;
  const expired = await sources.transactions.run(async () => {
    const done = await sources.requests.expireIfDue(request.id, now);
    if (done !== null) {
      await release.release(done.id);
      await sources.notices.expired(done);
    }
    return done;
  });
  return (
    expired ?? (await sources.requests.findForAdmin(request.id)) ?? request
  );
}
