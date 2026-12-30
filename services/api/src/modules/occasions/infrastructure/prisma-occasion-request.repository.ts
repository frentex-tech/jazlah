import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageCursor } from '@common/pagination/page-cursor.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { NewOccasionRequest } from '../domain/new-occasion-request.type';
import type { NewOccasionRequestEvent } from '../domain/new-occasion-request-event.type';
import type { OccasionBalanceDue } from '../domain/occasion-balance-due.type';
import { occasionAdminRank } from '../domain/occasion-admin-rank';
import type { OccasionAdminListFilter } from '../domain/occasion-admin-list-filter.type';
import type { OccasionAnimalLineChange } from '../domain/occasion-animal-line-change.type';
import type { OccasionRequest } from '../domain/occasion-request.type';
import { OCCASION_REMINDER_STATUSES } from '../domain/occasion-reminder-statuses.constants';
import { OCCASION_REQUEST_STATUSES } from '../domain/occasion-request-statuses.constants';
import type { OccasionStatusCounts } from '../domain/occasion-status-counts.type';
import type { OccasionRequestRepository } from '../domain/ports/occasion-request.repository.port';
import { OCCASION_REQUEST_INCLUDE } from './occasion-request-include.constants';
import type { OccasionRequestRow } from './occasion-request-row.type';
import { OccasionMapper } from './occasion.mapper';

/** What `isQuoteExpired` says, as a `where` (the job's batch and the conditional expiry). */
const dueForExpiry = (now: Date): Prisma.OccasionRequestWhereInput => ({
  status: { in: ['quoted', 'accepted'] },
  orderId: null,
  quoteExpiresAt: { lte: now },
});

/** A `deposit_paid` balance not set to cash, due by `until` and not marked overdue (the balance-due job). */
const balanceDueBy = (until: Date): Prisma.OccasionRequestWhereInput => ({
  status: 'deposit_paid',
  // `not: 'cod'` would also drop the nulls (SQL `<>`), so name both allowed values.
  OR: [{ balanceMethod: null }, { balanceMethod: 'online' }],
  balanceOverdueAt: null,
  balanceDueAt: { lte: until },
});

/** An `accepted` request whose order waits and whose quote ran out (the expiry job). */
const orderDueForExpiry = (now: Date): Prisma.OccasionRequestWhereInput => ({
  status: 'accepted',
  orderId: { not: null },
  quoteExpiresAt: { lte: now },
});

/** A balance still due and marked overdue (the admin alert). */
const BALANCE_OVERDUE: Prisma.OccasionRequestWhereInput = {
  status: 'deposit_paid',
  balanceOverdueAt: { not: null },
};

/** `OccasionRequestRepository` on `occasion_requests`, `occasion_request_lines` and `occasion_request_events`. */
@Injectable()
export class PrismaOccasionRequestRepository implements OccasionRequestRepository {
  constructor(private readonly db: DbContext) {}

  async create(request: NewOccasionRequest): Promise<OccasionRequest> {
    const row = await this.query(() =>
      this.db.client.occasionRequest.create({
        data: {
          userId: request.userId,
          typeId: request.typeId,
          status: request.status,
          hostName: request.hostName,
          guestCount: request.guestCount,
          eventDate: OccasionMapper.fromCalendarDate(request.eventDate),
          windowStart: request.window.start,
          windowEnd: request.window.end,
          fulfilment: request.fulfilment,
          ...(request.address === null
            ? {}
            : { addressSnapshot: { ...request.address } }),
          savedAddressId: request.savedAddressId,
          locationNote: request.locationNote,
          notes: request.notes,
          estimateHalalas: BigInt(request.estimate.halalas),
          ...quoteColumns(request),
          createdAt: request.createdAt,
          lines: {
            create: request.lines.map((line, position) => ({
              position,
              productId: line.productId,
              sizeId: line.sizeId,
              quantity: line.quantity,
              cuttingStyleId: line.cuttingStyleId,
              packaging: line.packaging,
              exclusionItemIds: [...line.exclusionItemIds],
              cookDishId: line.cookDishId,
              estimateUnitHalalas: line.estimateUnit.halalas,
              unitHalalas: line.unit.halalas,
              cookExtraHalalas: line.cookExtraPerUnit.halalas,
              snapshot: line.names,
            })),
          },
          events: { create: request.events.map(toEventData) },
        },
        include: OCCASION_REQUEST_INCLUDE,
      }),
    );
    return OccasionMapper.toRequest(row);
  }

  async findForUser(
    id: string,
    userId: string,
  ): Promise<OccasionRequest | null> {
    return this.findOne({ id, userId });
  }

  async findForAdmin(id: string): Promise<OccasionRequest | null> {
    return this.findOne({ id });
  }

  async lockForWrite(id: string): Promise<OccasionRequest | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "occasion_requests" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    return this.findOne({ id });
  }

  async applyAnimalLineChange(
    id: string,
    change: OccasionAnimalLineChange,
  ): Promise<OccasionRequest> {
    if (change.removeLineIds.length > 0)
      await this.query(() =>
        this.db.client.occasionRequestLine.deleteMany({
          where: { requestId: id, id: { in: [...change.removeLineIds] } },
        }),
      );
    const line = change.add;
    if (line !== null) {
      const last = await this.query(() =>
        this.db.client.occasionRequestLine.aggregate({
          where: { requestId: id },
          _max: { position: true },
        }),
      );
      await this.query(() =>
        this.db.client.occasionRequestLine.create({
          data: {
            requestId: id,
            position: (last._max.position ?? -1) + 1,
            productId: line.productId,
            sizeId: line.sizeId,
            quantity: line.quantity,
            cuttingStyleId: line.cuttingStyleId,
            packaging: line.packaging,
            exclusionItemIds: [...line.exclusionItemIds],
            cookDishId: line.cookDishId,
            estimateUnitHalalas: line.estimateUnit.halalas,
            unitHalalas: line.unit.halalas,
            cookExtraHalalas: line.cookExtraPerUnit.halalas,
            snapshot: line.names,
          },
        }),
      );
    }
    const stored = await this.findOne({ id });
    if (stored === null) throw new RangeError(`Request ${id} vanished`);
    return stored;
  }

  async save(
    request: OccasionRequest,
    events: readonly NewOccasionRequestEvent[],
  ): Promise<OccasionRequest> {
    await this.query(() =>
      this.db.client.occasionRequest.update({
        where: { id: request.id },
        data: {
          status: request.status,
          ...quoteColumns(request),
          orderId: request.orderId,
          balanceMethod: request.balanceMethod,
          balanceDueAt: request.balanceDueAt,
          depositPaidAt: request.depositPaidAt,
          events: { create: events.map(toEventData) },
        },
      }),
    );
    for (const line of request.lines) {
      await this.query(() =>
        this.db.client.occasionRequestLine.updateMany({
          where: { id: line.id, requestId: request.id },
          data: { unitHalalas: line.unit.halalas },
        }),
      );
    }
    const saved = await this.findOne({ id: request.id });
    if (saved === null) throw new RangeError(`Request ${request.id} vanished`);
    return saved;
  }

  async listForCustomer(
    userId: string,
    page: PageRequest,
  ): Promise<Page<OccasionRequest>> {
    const rows = await this.rowsAfter({ userId }, page.cursor, page.limit + 1);
    return toRankedPage(rows, page.limit, () => 0);
  }

  async listForAdmin(
    filter: OccasionAdminListFilter,
    page: PageRequest,
  ): Promise<Page<OccasionRequest>> {
    const where = toAdminWhere(filter);
    const take = page.limit + 1;
    const queueFirst =
      filter.status === undefined && (page.cursor?.rank ?? 0) === 0;
    const rows: OccasionRequestRow[] = [];
    if (queueFirst) {
      rows.push(
        ...(await this.rowsAfter(
          { AND: [where, { status: 'needs_quote' }] },
          page.cursor,
          take,
        )),
      );
    }
    if (rows.length < take) {
      rows.push(
        ...(await this.rowsAfter(
          filter.status === undefined
            ? { AND: [where, { status: { not: 'needs_quote' } }] }
            : where,
          queueFirst ? null : page.cursor,
          take - rows.length,
        )),
      );
    }
    return toRankedPage(rows, page.limit, (row) =>
      occasionAdminRank(row.status),
    );
  }

  async countByStatus(): Promise<OccasionStatusCounts> {
    const groups = await this.query(() =>
      this.db.client.occasionRequest.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
    );
    const count = (status: (typeof OCCASION_REQUEST_STATUSES)[number]) =>
      groups.find((group) => group.status === status)?._count._all ?? 0;
    return {
      needs_quote: count('needs_quote'),
      quoted: count('quoted'),
      accepted: count('accepted'),
      deposit_paid: count('deposit_paid'),
      scheduled: count('scheduled'),
      fulfilled: count('fulfilled'),
      cancelled: count('cancelled'),
      expired: count('expired'),
    };
  }

  async listDueForExpiry(now: Date, limit: number): Promise<readonly string[]> {
    const rows = await this.query(() =>
      this.db.client.occasionRequest.findMany({
        where: dueForExpiry(now),
        orderBy: [{ quoteExpiresAt: 'asc' }, { id: 'asc' }],
        take: limit,
        select: { id: true },
      }),
    );
    return rows.map(({ id }) => id);
  }

  async expireIfDue(id: string, now: Date): Promise<OccasionRequest | null> {
    const { count } = await this.query(() =>
      this.db.client.occasionRequest.updateMany({
        where: { id, ...dueForExpiry(now) },
        data: { status: 'expired' },
      }),
    );
    if (count === 0) return null;
    await this.query(() =>
      this.db.client.occasionRequestEvent.create({
        data: {
          requestId: id,
          ...toEventData({
            kind: 'expired',
            actorType: 'system',
            actorId: null,
            note: null,
            at: now,
          }),
        },
      }),
    );
    return this.findOne({ id });
  }

  async listBalanceDue(until: Date): Promise<readonly OccasionBalanceDue[]> {
    const rows = await this.query(() =>
      this.db.client.occasionRequest.findMany({
        where: balanceDueBy(until),
        orderBy: [{ balanceDueAt: 'asc' }, { id: 'asc' }],
        select: { id: true, balanceDueAt: true },
      }),
    );
    return rows.flatMap(({ id, balanceDueAt }) =>
      balanceDueAt === null ? [] : [{ id, balanceDueAt }],
    );
  }

  async markBalanceOverdueIfDue(
    id: string,
    now: Date,
  ): Promise<OccasionRequest | null> {
    const { count } = await this.query(() =>
      this.db.client.occasionRequest.updateMany({
        where: { id, ...balanceDueBy(now) },
        data: { balanceOverdueAt: now },
      }),
    );
    if (count === 0) return null;
    await this.query(() =>
      this.db.client.occasionRequestEvent.create({
        data: {
          requestId: id,
          ...toEventData({
            kind: 'balance_overdue',
            actorType: 'system',
            actorId: null,
            note: null,
            at: now,
          }),
        },
      }),
    );
    return this.findOne({ id });
  }

  async listNeedsQuoteIdsOf(userId: string): Promise<readonly string[]> {
    const rows = await this.query(() =>
      this.db.client.occasionRequest.findMany({
        where: {
          userId,
          status: 'needs_quote',
          lines: { none: { cookDishId: { not: null } } },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true },
      }),
    );
    return rows.map(({ id }) => id);
  }

  async listForReminder(eventDate: string): Promise<readonly string[]> {
    const rows = await this.query(() =>
      this.db.client.occasionRequest.findMany({
        where: {
          status: { in: [...OCCASION_REMINDER_STATUSES] },
          eventDate: OccasionMapper.fromCalendarDate(eventDate),
        },
        orderBy: { id: 'asc' },
        select: { id: true },
      }),
    );
    return rows.map(({ id }) => id);
  }

  async lockForOrder(orderId: string): Promise<OccasionRequest | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "occasion_requests" WHERE "order_id" = ${orderId}::uuid FOR UPDATE`,
    );
    return this.findOne({ orderId });
  }

  async listOrdersDueForExpiry(
    now: Date,
    limit: number,
  ): Promise<readonly Readonly<{ requestId: string; orderId: string }>[]> {
    const rows = await this.query(() =>
      this.db.client.occasionRequest.findMany({
        where: orderDueForExpiry(now),
        orderBy: [{ quoteExpiresAt: 'asc' }, { id: 'asc' }],
        take: limit,
        select: { id: true, orderId: true },
      }),
    );
    return rows.flatMap(({ id, orderId }) =>
      orderId === null ? [] : [{ requestId: id, orderId }],
    );
  }

  async listEndedWithOrder(
    fromDate: string,
    limit: number,
  ): Promise<readonly Readonly<{ requestId: string; orderId: string }>[]> {
    const rows = await this.query(() =>
      this.db.client.occasionRequest.findMany({
        where: {
          status: { in: ['cancelled', 'expired'] },
          orderId: { not: null },
          eventDate: { gte: OccasionMapper.fromCalendarDate(fromDate) },
        },
        orderBy: [{ eventDate: 'asc' }, { id: 'asc' }],
        take: limit,
        select: { id: true, orderId: true },
      }),
    );
    return rows.flatMap(({ id, orderId }) =>
      orderId === null ? [] : [{ requestId: id, orderId }],
    );
  }

  async expireWithOrderIfDue(
    id: string,
    now: Date,
  ): Promise<OccasionRequest | null> {
    const { count } = await this.query(() =>
      this.db.client.occasionRequest.updateMany({
        where: { id, ...orderDueForExpiry(now) },
        data: { status: 'expired' },
      }),
    );
    if (count === 0) return null;
    await this.query(() =>
      this.db.client.occasionRequestEvent.create({
        data: {
          requestId: id,
          ...toEventData({
            kind: 'expired',
            actorType: 'system',
            actorId: null,
            note: null,
            at: now,
          }),
        },
      }),
    );
    return this.findOne({ id });
  }

  countBalanceOverdue(): Promise<number> {
    return this.query(() =>
      this.db.client.occasionRequest.count({ where: BALANCE_OVERDUE }),
    );
  }

  private async findOne(
    where: Prisma.OccasionRequestWhereInput,
  ): Promise<OccasionRequest | null> {
    const row = await this.query(() =>
      this.db.client.occasionRequest.findFirst({
        where,
        include: OCCASION_REQUEST_INCLUDE,
      }),
    );
    return row === null ? null : OccasionMapper.toRequest(row);
  }

  /** Up to `take` rows of `where` strictly after `cursor`, newest first. */
  private rowsAfter(
    where: Prisma.OccasionRequestWhereInput,
    cursor: PageCursor | null,
    take: number,
  ): Promise<OccasionRequestRow[]> {
    return this.query(() =>
      this.db.client.occasionRequest.findMany({
        where: { AND: [where], ...keysetAfter(cursor) },
        orderBy: [...KEYSET_ORDER],
        take,
        include: OCCASION_REQUEST_INCLUDE,
      }),
    );
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

/** The columns a transition may change, beside the status. */
function quoteColumns(
  request: Pick<
    OccasionRequest,
    | 'quoted'
    | 'carcassUnit'
    | 'services'
    | 'delivery'
    | 'quoteNote'
    | 'quotedAt'
    | 'quotedById'
    | 'quoteExpiresAt'
    | 'depositPct'
    | 'reviewReason'
    | 'changeRequestNote'
    | 'cancelledBy'
    | 'cancelReason'
  >,
) {
  return {
    quotedHalalas:
      request.quoted === null ? null : BigInt(request.quoted.halalas),
    carcassUnitHalalas: request.carcassUnit?.halalas ?? null,
    servicesHalalas: request.services.halalas,
    deliveryHalalas: request.delivery.halalas,
    quoteNote: request.quoteNote,
    quotedAt: request.quotedAt,
    quotedById: request.quotedById,
    quoteExpiresAt: request.quoteExpiresAt,
    depositPct: request.depositPct,
    reviewReason: request.reviewReason,
    changeRequestNote: request.changeRequestNote,
    cancelledBy: request.cancelledBy,
    cancelReason: request.cancelReason,
  };
}

function toEventData(event: NewOccasionRequestEvent) {
  return {
    kind: event.kind,
    actorType: event.actorType,
    actorId: event.actorId,
    note: event.note,
    createdAt: event.at,
  };
}

/** The admin filters; the search's `OR` sits under `AND`, apart from the keyset's. */
function toAdminWhere(
  filter: OccasionAdminListFilter,
): Prisma.OccasionRequestWhereInput {
  const all: Prisma.OccasionRequestWhereInput[] = [];
  if (filter.status !== undefined) all.push({ status: filter.status });
  if (filter.balanceOverdue === true) all.push(BALANCE_OVERDUE);
  if (filter.eventFrom !== undefined) {
    all.push({
      eventDate: { gte: OccasionMapper.fromCalendarDate(filter.eventFrom) },
    });
  }
  if (filter.eventTo !== undefined) {
    all.push({
      eventDate: { lte: OccasionMapper.fromCalendarDate(filter.eventTo) },
    });
  }
  const { search } = filter;
  if (search !== undefined) {
    const any: Prisma.OccasionRequestWhereInput[] = [];
    if (search.number !== null) any.push({ number: search.number });
    if (search.orderIds.length > 0)
      any.push({ orderId: { in: [...search.orderIds] } });
    if (search.userIds.length > 0)
      any.push({ userId: { in: [...search.userIds] } });
    all.push(any.length === 0 ? { id: { in: [] } } : { OR: any });
  }
  return { AND: all };
}

/** A page from up to `limit + 1` rows; the cursor carries the last item's rank. */
function toRankedPage(
  rows: readonly OccasionRequestRow[],
  limit: number,
  rankOf: (row: OccasionRequestRow) => number,
): Page<OccasionRequest> {
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return {
    items: items.map((row) => OccasionMapper.toRequest(row)),
    nextCursor:
      rows.length > limit && last !== undefined
        ? { createdAt: last.createdAt, id: last.id, rank: rankOf(last) }
        : null,
  };
}
