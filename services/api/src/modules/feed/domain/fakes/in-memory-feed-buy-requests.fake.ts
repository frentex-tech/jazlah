import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { FeedBuyRequestBoardPage } from '../feed-buy-request-board-page.type';
import type { FeedBuyRequestBoardQuery } from '../feed-buy-request-board-query.type';
import type { FeedBuyRequestFields } from '../feed-buy-request-fields.type';
import { buyRequestStatusAt } from '../feed-buy-request.state-machine';
import type { FeedBuyRequestStatus } from '../feed-buy-request-status.type';
import type { FeedBuyRequest } from '../feed-buy-request.type';
import type { FeedLocation } from '../feed-location.type';
import type { FeedTypeRef } from '../feed-type-ref.type';
import type { NewFeedBuyRequest } from '../new-feed-buy-request.type';
import type { FeedBuyRequestRepository } from '../ports/feed-buy-request.repository.port';

export const ALFALFA: FeedTypeRef & { isHidden: boolean } = {
  id: '00000000-0000-4000-8000-0000000f0001',
  code: 'alfalfa',
  name: { ar: 'برسيم', en: 'Alfalfa' },
  isHidden: false,
};

/** A stored open request with `overrides` (unit tests only). */
export function feedBuyRequestFixture(
  overrides: Partial<FeedBuyRequest> = {},
): FeedBuyRequest {
  return {
    id: '00000000-0000-4000-8000-0000000b0001',
    requesterId: 'buyer-1',
    requesterActive: true,
    type: { id: ALFALFA.id, code: ALFALFA.code, name: ALFALFA.name },
    quantity: 5,
    unit: 'ton',
    unitWeightKg: null,
    budgetHalalasPerUnit: 185000,
    city: 'الرياض',
    location: null,
    neededBy: null,
    notes: null,
    status: 'open',
    expiresAt: new Date('2027-01-09T09:00:00.000Z'),
    responsesCount: 0,
    removedReasonCode: null,
    removedNote: null,
    createdAt: new Date('2026-12-26T08:00:00.000Z'),
    updatedAt: new Date('2026-12-26T08:00:00.000Z'),
    ...overrides,
  };
}

/** Metres between two points, flat-earth (the fake's stand-in for PostGIS). */
function metres(a: FeedLocation, b: FeedLocation): number {
  const dLat = (a.latitude - b.latitude) * 111_320;
  const dLng =
    (a.longitude - b.longitude) *
    111_320 *
    Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(dLat, dLng);
}

/** FeedBuyRequestRepository in memory (unit tests only). */
export class InMemoryFeedBuyRequests implements FeedBuyRequestRepository {
  readonly rows = new Map<string, FeedBuyRequest>();
  readonly types = new Map<string, FeedTypeRef & { isHidden: boolean }>([
    [ALFALFA.id, ALFALFA],
  ]);
  /** `${requestId}:${sellerId}` of each response. */
  readonly responses = new Set<string>();
  readonly locks: string[] = [];
  private nextId = 1;

  constructor(requests: readonly FeedBuyRequest[] = []) {
    for (const request of requests) this.rows.set(request.id, request);
  }

  typeOf(
    typeId: string,
  ): Promise<(FeedTypeRef & { isHidden: boolean }) | null> {
    return Promise.resolve(this.types.get(typeId) ?? null);
  }

  lockRequester(requesterId: string): Promise<void> {
    this.locks.push(requesterId);
    return Promise.resolve();
  }

  countOpen(requesterId: string, now: Date): Promise<number> {
    return Promise.resolve(
      [...this.rows.values()].filter(
        (row) =>
          row.requesterId === requesterId &&
          buyRequestStatusAt(row, now) === 'open',
      ).length,
    );
  }

  create(request: NewFeedBuyRequest): Promise<string> {
    const id = `00000000-0000-4000-8000-0000000a${String(this.nextId++).padStart(4, '0')}`;
    const type = this.types.get(request.typeId) ?? ALFALFA;
    this.rows.set(id, {
      ...this.withFields(feedBuyRequestFixture(), request),
      id,
      requesterId: request.requesterId,
      type: { id: type.id, code: type.code, name: type.name },
      expiresAt: request.expiresAt,
      createdAt: request.createdAt,
      updatedAt: request.createdAt,
    });
    return Promise.resolve(id);
  }

  findById(id: string): Promise<FeedBuyRequest | null> {
    const row = this.rows.get(id);
    return Promise.resolve(row === undefined ? null : this.counted(row));
  }

  lockById(id: string): Promise<FeedBuyRequest | null> {
    this.locks.push(id);
    return this.findById(id);
  }

  update(
    id: string,
    fields: FeedBuyRequestFields,
    expiresAt: Date,
  ): Promise<void> {
    const row = this.rows.get(id);
    if (row !== undefined) {
      const type = this.types.get(fields.typeId) ?? row.type;
      this.rows.set(id, {
        ...this.withFields(row, fields),
        type: { id: type.id, code: type.code, name: type.name },
        expiresAt,
      });
    }
    return Promise.resolve();
  }

  setStatus(id: string, status: FeedBuyRequestStatus): Promise<void> {
    const row = this.rows.get(id);
    if (row !== undefined) this.rows.set(id, { ...row, status });
    return Promise.resolve();
  }

  listForRequester(
    requesterId: string,
    status: FeedBuyRequestStatus | null,
    page: PageRequest,
    now: Date,
  ): Promise<Page<FeedBuyRequest>> {
    const rows = [...this.rows.values()]
      .filter(
        (row) =>
          row.requesterId === requesterId &&
          (status === null || buyRequestStatusAt(row, now) === status),
      )
      .map((row) => this.counted(row));
    return Promise.resolve(keysetPage(rows, page));
  }

  board(
    query: FeedBuyRequestBoardQuery,
    now: Date,
  ): Promise<FeedBuyRequestBoardPage> {
    const { near } = query;
    const matching = [...this.rows.values()]
      .filter(
        (row) =>
          row.requesterActive &&
          !(query.hiddenUserIds ?? []).includes(row.requesterId) &&
          buyRequestStatusAt(row, now) === 'open' &&
          (query.typeId === null || row.type.id === query.typeId) &&
          (query.city === null || row.city === query.city),
      )
      .map((row) => ({
        request: this.counted(row),
        distanceM:
          near === null || row.location === null
            ? null
            : metres(row.location, near),
      }));
    const key = (row: (typeof matching)[number]): [number, string] =>
      query.sort === 'newest'
        ? [-row.request.createdAt.getTime(), row.request.id]
        : [row.distanceM ?? Number.MAX_VALUE, row.request.id];
    const sorted = matching.sort((a, b) => {
      const [ka, ia] = key(a);
      const [kb, ib] = key(b);
      const byId = ia < ib ? -1 : ia > ib ? 1 : 0;
      return ka - kb || (query.sort === 'newest' ? -byId : byId);
    });
    const { after } = query;
    const start =
      after === null
        ? 0
        : sorted.findIndex((row) => row.request.id === after.id) + 1;
    const rows = sorted.slice(start, start + query.limit);
    return Promise.resolve({
      rows,
      hasMore: sorted.length > start + query.limit,
      totalCount: matching.length,
    });
  }

  findMany(ids: readonly string[]): Promise<FeedBuyRequest[]> {
    return Promise.resolve(
      ids.flatMap((id) => {
        const row = this.rows.get(id);
        return row === undefined ? [] : [this.counted(row)];
      }),
    );
  }

  hasResponded(requestId: string, sellerId: string): Promise<boolean> {
    return Promise.resolve(this.responses.has(`${requestId}:${sellerId}`));
  }

  recordResponse(requestId: string, sellerId: string): Promise<boolean> {
    const key = `${requestId}:${sellerId}`;
    const added = !this.responses.has(key);
    this.responses.add(key);
    return Promise.resolve(added);
  }

  expireDue(now: Date, batch: number): Promise<number> {
    const due = [...this.rows.values()]
      .filter((row) => row.status === 'open' && row.expiresAt <= now)
      .slice(0, batch);
    for (const row of due) this.rows.set(row.id, { ...row, status: 'expired' });
    return Promise.resolve(due.length);
  }

  private counted(row: FeedBuyRequest): FeedBuyRequest {
    const responses = [...this.responses].filter((key) =>
      key.startsWith(`${row.id}:`),
    ).length;
    return { ...row, responsesCount: responses };
  }

  private withFields(
    row: FeedBuyRequest,
    fields: FeedBuyRequestFields,
  ): FeedBuyRequest {
    return {
      ...row,
      quantity: fields.quantity,
      unit: fields.unit,
      unitWeightKg: fields.unitWeightKg,
      budgetHalalasPerUnit: fields.budgetHalalasPerUnit,
      city: fields.city,
      location: fields.location,
      neededBy: fields.neededBy,
      notes: fields.notes,
    };
  }
}
