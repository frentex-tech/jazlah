import type { OccasionRequest } from './occasion-request.type';

/**
 * Whether the request is due to expire (contract §3, and the manager's expiry on read): it
 * is `quoted` or `accepted`, has no order, and `now` has reached `quoteExpiresAt` (exactly
 * at it is already expired). The job and every read apply it through
 * `OccasionRequestRepository.expireIfDue`.
 */
export function isQuoteExpired(
  request: Pick<OccasionRequest, 'status' | 'quoteExpiresAt' | 'orderId'>,
  now: Date,
): boolean {
  return (
    (request.status === 'quoted' || request.status === 'accepted') &&
    request.orderId === null &&
    request.quoteExpiresAt !== null &&
    now.getTime() >= request.quoteExpiresAt.getTime()
  );
}
