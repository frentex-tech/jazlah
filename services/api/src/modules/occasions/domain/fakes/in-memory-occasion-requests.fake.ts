import type { OccasionAnimalLineChange } from '../occasion-animal-line-change.type';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { isQuoteExpired } from '../is-quote-expired';
import type { NewOccasionRequest } from '../new-occasion-request.type';
import type { OccasionBalanceDue } from '../occasion-balance-due.type';
import type { NewOccasionRequestEvent } from '../new-occasion-request-event.type';
import { occasionAdminRank } from '../occasion-admin-rank';
import type { OccasionAdminListFilter } from '../occasion-admin-list-filter.type';
import type { OccasionRequest } from '../occasion-request.type';
import { OCCASION_REMINDER_STATUSES } from '../occasion-reminder-statuses.constants';
import type { OccasionRequestEvent } from '../occasion-request-event.type';
import { OCCASION_REQUEST_STATUSES } from '../occasion-request-statuses.constants';
import type { OccasionStatusCounts } from '../occasion-status-counts.type';
import type { OccasionTypeRef } from '../occasion-type-ref.type';
import type { OccasionRequestRepository } from '../ports/occasion-request.repository.port';

const AQIQAH: OccasionTypeRef = {
  id: '5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10',
  code: 'aqiqah',
  name: { ar: 'عقيقة', en: 'Aqiqah' },
};

/**
 * OccasionRequestRepository in memory (unit tests only). Numbers start at 1001 as the
 * sequence does; `locks` lists the ids locked, in order; `types` names the types a request
 * can point at (an unknown `typeId` is a test mistake and throws).
 */
export class InMemoryOccasionRequests implements OccasionRequestRepository {
  requests: OccasionRequest[] = [];
  locks: string[] = [];
  private nextId = 1;
  private nextNumber = 1001;

  constructor(readonly types: readonly OccasionTypeRef[] = [AQIQAH]) {}

  create(request: NewOccasionRequest): Promise<OccasionRequest> {
    const { typeId, lines, events, ...fields } = request;
    const type = this.types.find((t) => t.id === typeId);
    if (type === undefined) throw new Error(`Unknown occasion type ${typeId}`);
    const stored: OccasionRequest = {
      ...fields,
      id: `occasion-${this.nextId++}`,
      number: this.nextNumber++,
      type,
      lines: lines.map((line, position) => ({
        ...line,
        id: `line-${this.nextId++}`,
        position,
      })),
      events: events.map((event) => this.toEvent(event)),
      updatedAt: request.createdAt,
    };
    this.requests = [...this.requests, stored];
    return Promise.resolve(stored);
  }

  findForUser(id: string, userId: string): Promise<OccasionRequest | null> {
    return Promise.resolve(
      this.requests.find((r) => r.id === id && r.userId === userId) ?? null,
    );
  }

  listNeedsQuoteIdsOf(userId: string): Promise<readonly string[]> {
    return Promise.resolve(
      this.requests
        .filter(
          (r) =>
            r.userId === userId &&
            r.status === 'needs_quote' &&
            r.lines.every((line) => line.cookDishId === null),
        )
        .map((r) => r.id),
    );
  }

  findForAdmin(id: string): Promise<OccasionRequest | null> {
    return Promise.resolve(this.requests.find((r) => r.id === id) ?? null);
  }

  lockForWrite(id: string): Promise<OccasionRequest | null> {
    this.locks.push(id);
    return this.findForAdmin(id);
  }

  applyAnimalLineChange(
    id: string,
    change: OccasionAnimalLineChange,
  ): Promise<OccasionRequest> {
    const request = this.requests.find((r) => r.id === id);
    if (request === undefined) throw new RangeError(`No request ${id}`);
    const kept = request.lines.filter(
      (line) => !change.removeLineIds.includes(line.id),
    );
    const position = Math.max(-1, ...request.lines.map((l) => l.position)) + 1;
    const stored: OccasionRequest = {
      ...request,
      lines:
        change.add === null
          ? kept
          : [
              ...kept,
              { ...change.add, id: `${id}-line-${position}`, position },
            ],
    };
    this.requests = this.requests.map((r) => (r.id === id ? stored : r));
    return Promise.resolve(stored);
  }

  save(
    request: OccasionRequest,
    events: readonly NewOccasionRequestEvent[],
  ): Promise<OccasionRequest> {
    const stored: OccasionRequest = {
      ...request,
      events: [...request.events, ...events.map((e) => this.toEvent(e))],
    };
    this.requests = this.requests.map((r) =>
      r.id === request.id ? stored : r,
    );
    return Promise.resolve(stored);
  }

  listForCustomer(
    userId: string,
    page: PageRequest,
  ): Promise<Page<OccasionRequest>> {
    return Promise.resolve(
      ranked(
        this.requests.filter((r) => r.userId === userId),
        page,
        () => 0,
      ),
    );
  }

  listForAdmin(
    filter: OccasionAdminListFilter,
    page: PageRequest,
  ): Promise<Page<OccasionRequest>> {
    const { search } = filter;
    const rows = this.requests.filter(
      (r) =>
        (filter.status === undefined || r.status === filter.status) &&
        (filter.eventFrom === undefined || r.eventDate >= filter.eventFrom) &&
        (filter.eventTo === undefined || r.eventDate <= filter.eventTo) &&
        (filter.balanceOverdue !== true ||
          (r.status === 'deposit_paid' && r.balanceOverdueAt !== null)) &&
        (search === undefined ||
          r.number === search.number ||
          (r.orderId !== null && search.orderIds.includes(r.orderId)) ||
          search.userIds.includes(r.userId)),
    );
    return Promise.resolve(
      ranked(rows, page, (r) => occasionAdminRank(r.status)),
    );
  }

  countByStatus(): Promise<OccasionStatusCounts> {
    const counts = Object.fromEntries(
      OCCASION_REQUEST_STATUSES.map((status) => [
        status,
        this.requests.filter((r) => r.status === status).length,
      ]),
    ) as OccasionStatusCounts;
    return Promise.resolve(counts);
  }

  listDueForExpiry(now: Date, limit: number): Promise<readonly string[]> {
    return Promise.resolve(
      this.requests
        .filter((r) => isQuoteExpired(r, now))
        .sort(
          (a, b) =>
            (a.quoteExpiresAt?.getTime() ?? 0) -
            (b.quoteExpiresAt?.getTime() ?? 0),
        )
        .slice(0, limit)
        .map((r) => r.id),
    );
  }

  async expireIfDue(id: string, now: Date): Promise<OccasionRequest | null> {
    const request = this.requests.find((r) => r.id === id);
    if (request === undefined || !isQuoteExpired(request, now)) return null;
    return this.save({ ...request, status: 'expired', updatedAt: now }, [
      {
        kind: 'expired',
        actorType: 'system',
        actorId: null,
        note: null,
        at: now,
      },
    ]);
  }

  listBalanceDue(until: Date): Promise<readonly OccasionBalanceDue[]> {
    return Promise.resolve(
      this.requests
        .flatMap((r) =>
          r.balanceDueAt !== null && isBalanceDue(r, until)
            ? [{ id: r.id, balanceDueAt: r.balanceDueAt }]
            : [],
        )
        .sort((a, b) => a.balanceDueAt.getTime() - b.balanceDueAt.getTime()),
    );
  }

  async markBalanceOverdueIfDue(
    id: string,
    now: Date,
  ): Promise<OccasionRequest | null> {
    const request = this.requests.find((r) => r.id === id);
    if (request === undefined || !isBalanceDue(request, now)) return null;
    return this.save({ ...request, balanceOverdueAt: now, updatedAt: now }, [
      {
        kind: 'balance_overdue',
        actorType: 'system',
        actorId: null,
        note: null,
        at: now,
      },
    ]);
  }

  listForReminder(eventDate: string): Promise<readonly string[]> {
    return Promise.resolve(
      this.requests
        .filter(
          (r) =>
            r.eventDate === eventDate &&
            (OCCASION_REMINDER_STATUSES as readonly string[]).includes(
              r.status,
            ),
        )
        .map((r) => r.id),
    );
  }

  async lockForOrder(orderId: string): Promise<OccasionRequest | null> {
    const request = this.requests.find((r) => r.orderId === orderId);
    if (request === undefined) return null;
    return this.lockForWrite(request.id);
  }

  listOrdersDueForExpiry(
    now: Date,
    limit: number,
  ): Promise<readonly Readonly<{ requestId: string; orderId: string }>[]> {
    return Promise.resolve(
      this.requests
        .filter((r) => this.orderDue(r, now))
        .slice(0, limit)
        .flatMap((r) =>
          r.orderId === null ? [] : [{ requestId: r.id, orderId: r.orderId }],
        ),
    );
  }

  listEndedWithOrder(
    fromDate: string,
    limit: number,
  ): Promise<readonly Readonly<{ requestId: string; orderId: string }>[]> {
    return Promise.resolve(
      this.requests
        .filter(
          (r) =>
            (r.status === 'cancelled' || r.status === 'expired') &&
            r.orderId !== null &&
            r.eventDate >= fromDate,
        )
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
        .slice(0, limit)
        .flatMap((r) =>
          r.orderId === null ? [] : [{ requestId: r.id, orderId: r.orderId }],
        ),
    );
  }

  async expireWithOrderIfDue(
    id: string,
    now: Date,
  ): Promise<OccasionRequest | null> {
    const request = this.requests.find((r) => r.id === id);
    if (request === undefined || !this.orderDue(request, now)) return null;
    return this.save({ ...request, status: 'expired', updatedAt: now }, [
      {
        kind: 'expired',
        actorType: 'system',
        actorId: null,
        note: null,
        at: now,
      },
    ]);
  }

  countBalanceOverdue(): Promise<number> {
    return Promise.resolve(
      this.requests.filter(
        (r) => r.status === 'deposit_paid' && r.balanceOverdueAt !== null,
      ).length,
    );
  }

  private orderDue(request: OccasionRequest, now: Date): boolean {
    return (
      request.status === 'accepted' &&
      request.orderId !== null &&
      request.quoteExpiresAt !== null &&
      request.quoteExpiresAt.getTime() <= now.getTime()
    );
  }

  private toEvent(event: NewOccasionRequestEvent): OccasionRequestEvent {
    const { at, ...rest } = event;
    return { ...rest, id: `event-${this.nextId++}`, createdAt: at };
  }
}

/** What the Prisma repository's `balanceDueBy(until)` selects. */
function isBalanceDue(request: OccasionRequest, until: Date): boolean {
  return (
    request.status === 'deposit_paid' &&
    request.balanceMethod !== 'cod' &&
    request.balanceOverdueAt === null &&
    request.balanceDueAt !== null &&
    request.balanceDueAt.getTime() <= until.getTime()
  );
}

/** Ordered by rank, then newest first, then id; strictly after the cursor (a cursor without a rank is rank 0). */
function ranked(
  rows: readonly OccasionRequest[],
  page: PageRequest,
  rankOf: (row: OccasionRequest) => number,
): Page<OccasionRequest> {
  const key = (r: OccasionRequest) =>
    [rankOf(r), -r.createdAt.getTime(), r.id] as const;
  const before = (
    a: readonly [number, number, string],
    b: readonly [number, number, string],
  ): boolean =>
    a[0] !== b[0] ? a[0] < b[0] : a[1] !== b[1] ? a[1] < b[1] : a[2] > b[2];
  const sorted = [...rows].sort((a, b) =>
    before(key(a), key(b)) ? -1 : before(key(b), key(a)) ? 1 : 0,
  );
  const { cursor } = page;
  const after =
    cursor === null
      ? sorted
      : sorted.filter((r) =>
          before(
            [cursor.rank ?? 0, -cursor.createdAt.getTime(), cursor.id],
            key(r),
          ),
        );
  const items = after.slice(0, page.limit);
  const last = items.at(-1);
  return {
    items,
    nextCursor:
      after.length > page.limit && last !== undefined
        ? { createdAt: last.createdAt, id: last.id, rank: rankOf(last) }
        : null,
  };
}
