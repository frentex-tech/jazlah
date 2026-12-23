import type { OccasionRequest } from '../occasion-request.type';

export const OCCASION_NOTICES = Symbol('OCCASION_NOTICES');

/**
 * The customer's transactional notifications of a request (contract §10), written to the
 * notifications outbox inside the caller's transaction, keyed so a repeat sends nothing
 * twice while a later quote or a second expiry notifies again.
 */
export interface OccasionNotices {
  /** `occasion_quoted`: an admin priced the request (keyed by the quote's time). */
  quoted(request: OccasionRequest): Promise<void>;
  /** `occasion_rejected`: an admin turned the request down, with the reason. */
  rejected(request: OccasionRequest, reason: string): Promise<void>;
  /** `occasion_expired`: the quote ran out (the expiry job, or the expiry on read). */
  expired(request: OccasionRequest): Promise<void>;
}
