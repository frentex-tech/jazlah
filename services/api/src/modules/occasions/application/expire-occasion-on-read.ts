import type { TransactionRunner } from '@infra/database/transaction-runner';
import { isQuoteExpired } from '../domain/is-quote-expired';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionNotices } from '../domain/ports/occasion-notices.port';
import type { OccasionRequestRepository } from '../domain/ports/occasion-request.repository.port';

/**
 * The expiry on read (the manager's addition): a read request that is due to expire
 * (`isQuoteExpired`) and that the job has not reached yet is expired first, by the same
 * conditional update as the job, with its `expired` timeline row and the
 * `occasion_expired` notification in one transaction; only the call that expired it
 * notifies. Answers the request as it is now. Used by every customer and admin read and
 * by accept-quote.
 */
export async function expireOccasionOnRead(
  sources: Readonly<{
    requests: Pick<OccasionRequestRepository, 'expireIfDue' | 'findForAdmin'>;
    notices: OccasionNotices;
    transactions: Pick<TransactionRunner, 'run'>;
  }>,
  request: OccasionRequest,
  now: Date,
): Promise<OccasionRequest> {
  if (!isQuoteExpired(request, now)) return request;
  const expired = await sources.transactions.run(async () => {
    const done = await sources.requests.expireIfDue(request.id, now);
    if (done !== null) await sources.notices.expired(done);
    return done;
  });
  return (
    expired ?? (await sources.requests.findForAdmin(request.id)) ?? request
  );
}
