import type { OccasionRequest } from '../occasion-request.type';

export const OCCASION_NOTICES = Symbol('OCCASION_NOTICES');

/**
 * The customer's transactional notifications of a request (contract §10), written to the
 * notifications outbox inside the caller's transaction, keyed by request + kind so a
 * repeat sends nothing twice.
 */
export interface OccasionNotices {
  /** `occasion_expired`: the quote ran out (the expiry job, or the expiry on read). */
  expired(request: OccasionRequest): Promise<void>;
}
