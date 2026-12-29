import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { NewOccasionRequest } from '../new-occasion-request.type';
import type { OccasionBalanceDue } from '../occasion-balance-due.type';
import type { NewOccasionRequestEvent } from '../new-occasion-request-event.type';
import type { OccasionAdminListFilter } from '../occasion-admin-list-filter.type';
import type { OccasionAnimalLineChange } from '../occasion-animal-line-change.type';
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
   * Applies a locked request's linked-animal line change (`occasionAnimalLineChange`):
   * deletes `removeLineIds`, adds `add` after the last line. Answers the request as stored.
   */
  applyAnimalLineChange(
    id: string,
    change: OccasionAnimalLineChange,
  ): Promise<OccasionRequest>;

  /**
   * Writes a locked request after a transition: its status, quote, review, order and
   * cancel fields and each line's `unit`, and appends `events`. Answers it as stored.
   */
  save(
    request: OccasionRequest,
    events: readonly NewOccasionRequestEvent[],
  ): Promise<OccasionRequest>;

  /** The ids of one customer's `needs_quote` requests (the ones an animal may link to, animals.md §4.4), oldest first. */
  /** Without the cooked ones (no cooked line): a cooked request takes no animal. */
  listNeedsQuoteIdsOf(userId: string): Promise<readonly string[]>;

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

  /** The request of an order with its row locked (`SELECT … FOR UPDATE`); null for none (#122). */
  lockForOrder(orderId: string): Promise<OccasionRequest | null>;

  /**
   * Up to `limit` `cancelled` or `expired` requests with an order and an event day from
   * `fromDate` on, the earliest day first (the expiry job's release safety net).
   */
  listEndedWithOrder(
    fromDate: string,
    limit: number,
  ): Promise<readonly Readonly<{ requestId: string; orderId: string }>[]>;

  /**
   * Up to `limit` `accepted` requests with an order whose quote ran out at `now`, the
   * earliest expiry first (the expiry job: the order is still waiting for its first
   * payment, since a capture moves the request on).
   */
  listOrdersDueForExpiry(
    now: Date,
    limit: number,
  ): Promise<readonly Readonly<{ requestId: string; orderId: string }>[]>;

  /**
   * As `expireIfDue`, for an `accepted` request with an order (a conditional update);
   * the caller has locked the order and cancels it in the same transaction.
   */
  expireWithOrderIfDue(id: string, now: Date): Promise<OccasionRequest | null>;

  /** How many `deposit_paid` requests have a balance marked overdue (`balance_overdue_at`). */
  countBalanceOverdue(): Promise<number>;

  /**
   * The `deposit_paid` requests whose balance (not set to cash) is due by `until` and not
   * yet marked overdue, the earliest due first (the balance-due job, contract §6.3).
   * Unbounded: only the requests of the next day or so of events qualify.
   */
  listBalanceDue(until: Date): Promise<readonly OccasionBalanceDue[]>;

  /**
   * Marks one request's balance overdue (`balance_overdue_at = now`) if it is still
   * `deposit_paid`, not set to cash, unmarked and due at `now` (a conditional update, so a
   * repeat or a race does nothing) and appends its `balance_overdue` row by the system. The
   * request when this call marked it, else null.
   */
  markBalanceOverdueIfDue(
    id: string,
    now: Date,
  ): Promise<OccasionRequest | null>;

  /** Ids of the requests in `OCCASION_REMINDER_STATUSES` whose event day is `eventDate` (`yyyy-MM-dd`). */
  listForReminder(eventDate: string): Promise<readonly string[]>;
}
