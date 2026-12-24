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
  /** `occasion_balance_due`: the balance falls due at `dueAt`, 24 h from now (once per request). */
  balanceDue(request: OccasionRequest, dueAt: Date): Promise<void>;
  /** `occasion_balance_overdue`: the balance due at `dueAt` was not paid (keyed by `dueAt`). */
  balanceOverdue(request: OccasionRequest, dueAt: Date): Promise<void>;
  /** `occasion_reminder_d3`: 3 days to the event (keyed by the event day). */
  reminderD3(request: OccasionRequest): Promise<void>;
  /** `occasion_reminder_d1`: the event is tomorrow, with its arrival window (keyed by the event day). */
  reminderD1(request: OccasionRequest): Promise<void>;
}
