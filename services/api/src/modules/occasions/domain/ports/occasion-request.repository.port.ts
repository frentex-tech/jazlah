import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { NewOccasionRequest } from '../new-occasion-request.type';
import type { NewOccasionRequestEvent } from '../new-occasion-request-event.type';
import type { OccasionAdminListFilter } from '../occasion-admin-list-filter.type';
import type { OccasionRequest } from '../occasion-request.type';
import type { OccasionStatusCounts } from '../occasion-status-counts.type';

export const OCCASION_REQUESTS = Symbol('OCCASION_REQUESTS');

/**
 * The requests with their lines, type and timeline (tables `occasion_requests`,
 * `occasion_request_lines`, `occasion_request_events`). Writes run inside the caller's
 * transaction; take `lockForWrite` first.
 */
export interface OccasionRequestRepository {
  /** Stores a decided request (`openOccasionRequest`) with its lines and first timeline rows; the number comes from the sequence. */
  create(request: NewOccasionRequest): Promise<OccasionRequest>;

  /** The customer's own request; null for none or another customer's. */
  findForUser(id: string, userId: string): Promise<OccasionRequest | null>;

  findForAdmin(id: string): Promise<OccasionRequest | null>;

  /** The request with its row locked (`SELECT … FOR UPDATE`) for the rest of the transaction; null for none. */
  lockForWrite(id: string): Promise<OccasionRequest | null>;

  /**
   * Writes a locked request after a transition: its status, quote, review, order and
   * cancel fields and each line's `unit`, and appends `events`. Answers it as stored.
   */
  save(
    request: OccasionRequest,
    events: readonly NewOccasionRequestEvent[],
  ): Promise<OccasionRequest>;

  /** One customer's, newest first. */
  listForCustomer(
    userId: string,
    page: PageRequest,
  ): Promise<Page<OccasionRequest>>;

  /**
   * The admin queue. With `filter.status`, newest first; without it, `needs_quote` first and
   * then the rest, each newest first, the cursor carrying the group (`occasionAdminRank`).
   */
  listForAdmin(
    filter: OccasionAdminListFilter,
    page: PageRequest,
  ): Promise<Page<OccasionRequest>>;

  /** Requests per status, whatever the filters. */
  countByStatus(): Promise<OccasionStatusCounts>;

  /** Up to `limit` ids due to expire at `now` (`isQuoteExpired`), the earliest expiry first. */
  listDueForExpiry(now: Date, limit: number): Promise<readonly string[]>;

  /**
   * Expires one request if it is still due at `now` (a conditional update on its status,
   * so a repeat or a race does nothing) and appends its `expired` row by the system. The
   * expired request when this call expired it, else null. Used by the job and on read.
   */
  expireIfDue(id: string, now: Date): Promise<OccasionRequest | null>;
}
