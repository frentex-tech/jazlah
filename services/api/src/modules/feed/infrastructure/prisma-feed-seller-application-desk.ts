import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageCursor } from '@common/pagination/page-cursor.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { escapeLikePattern } from '@common/text/escape-like-pattern';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { UsersService } from '@modules/users';
import type { FeedRejectionReason } from '../domain/feed-rejection-reason.type';
import type { FeedSellerApplicationFilter } from '../domain/feed-seller-application-filter.type';
import type { FeedSellerApplicationRecord } from '../domain/feed-seller-application-record.type';
import type { FeedSellerApplicationStatus } from '../domain/feed-seller-application-status.type';
import type { FeedSellerApplicationDesk } from '../domain/ports/feed-seller-application-desk.port';
import { FEED_SELLER_APPLICATION_INCLUDE } from './feed-seller-application-include.constants';
import type { FeedSellerApplicationRow } from './feed-seller-application-row.type';
import { FeedSellerApplicationMapper } from './feed-seller-application.mapper';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Oldest first, the id breaking ties: the pending queue's order. */
const OLDEST_FIRST = [{ createdAt: 'asc' }, { id: 'asc' }] as const;

type Row = FeedSellerApplicationRow & Readonly<{ decidedBy: string | null }>;

/**
 * `FeedSellerApplicationDesk` on `feed_seller_applications`; approve also sets
 * `users.is_feed_seller` through `UsersService.markFeedSeller`, in the same (the
 * caller's) transaction.
 */
@Injectable()
export class PrismaFeedSellerApplicationDesk implements FeedSellerApplicationDesk {
  constructor(
    private readonly db: DbContext,
    private readonly users: UsersService,
  ) {}

  async list(
    filter: FeedSellerApplicationFilter,
    qUserIds: readonly string[],
    page: PageRequest,
  ): Promise<Page<FeedSellerApplicationRecord>> {
    const where = qWhere(filter.q, qUserIds);
    const take = page.limit + 1;
    if (filter.status !== undefined) {
      const rows = await this.rowsAfter(
        { AND: [where, { status: filter.status }] },
        filter.status === 'pending',
        page.cursor,
        take,
      );
      return toRankedPage(rows, page.limit, () => undefined);
    }
    // The pending group first (rank 0), then the rest (rank 1) from its start.
    const pendingFirst = (page.cursor?.rank ?? 0) === 0;
    const rows: Row[] = [];
    if (pendingFirst) {
      rows.push(
        ...(await this.rowsAfter(
          { AND: [where, { status: 'pending' }] },
          true,
          page.cursor,
          take,
        )),
      );
    }
    if (rows.length < take) {
      rows.push(
        ...(await this.rowsAfter(
          { AND: [where, { status: { not: 'pending' } }] },
          false,
          pendingFirst ? null : page.cursor,
          take - rows.length,
        )),
      );
    }
    return toRankedPage(rows, page.limit, (row) =>
      row.status === 'pending' ? 0 : 1,
    );
  }

  async find(id: string): Promise<FeedSellerApplicationRecord | null> {
    if (!UUID.test(id)) return null;
    const row = await this.query(() =>
      this.db.client.feedSellerApplication.findUnique({
        where: { id },
        include: FEED_SELLER_APPLICATION_INCLUDE,
      }),
    );
    return row === null ? null : toRecord(row);
  }

  async counts(): Promise<Record<FeedSellerApplicationStatus, number>> {
    const rows = await this.query(() =>
      this.db.client.feedSellerApplication.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
    );
    const counts = { pending: 0, approved: 0, rejected: 0 };
    for (const row of rows) counts[row.status] = row._count._all;
    return counts;
  }

  async lockForWrite(id: string): Promise<FeedSellerApplicationRecord | null> {
    if (!UUID.test(id)) return null;
    await this.query(
      () =>
        this.db.client
          .$executeRaw`SELECT 1 FROM "feed_seller_applications" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    return this.find(id);
  }

  async approve(
    id: string,
    decision: Readonly<{ actorId: string; at: Date }>,
  ): Promise<void> {
    const { userId } = await this.query(() =>
      this.db.client.feedSellerApplication.update({
        where: { id },
        data: {
          status: 'approved',
          decidedAt: decision.at,
          decidedBy: decision.actorId,
        },
        select: { userId: true },
      }),
    );
    await this.users.markFeedSeller(userId);
  }

  async reject(
    id: string,
    decision: Readonly<{
      reasonCode: FeedRejectionReason;
      note: string | null;
      actorId: string;
      at: Date;
    }>,
  ): Promise<void> {
    await this.query(() =>
      this.db.client.feedSellerApplication.update({
        where: { id },
        data: {
          status: 'rejected',
          rejectionReasonCode: decision.reasonCode,
          rejectionNote: decision.note,
          decidedAt: decision.at,
          decidedBy: decision.actorId,
        },
        select: { id: true },
      }),
    );
  }

  /** Up to `take` rows of `where` strictly after `cursor`, oldest or newest first. */
  private rowsAfter(
    where: Prisma.FeedSellerApplicationWhereInput,
    oldestFirst: boolean,
    cursor: PageCursor | null,
    take: number,
  ): Promise<Row[]> {
    return this.query(() =>
      this.db.client.feedSellerApplication.findMany({
        where: {
          AND: [
            where,
            oldestFirst ? keysetBefore(cursor) : keysetAfter(cursor),
          ],
        },
        include: FEED_SELLER_APPLICATION_INCLUDE,
        orderBy: oldestFirst ? [...OLDEST_FIRST] : [...KEYSET_ORDER],
        take,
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

/** `q`: the business name contains it, or the applicant is one of `userIds` (name or mobile). */
function qWhere(
  q: string | undefined,
  userIds: readonly string[],
): Prisma.FeedSellerApplicationWhereInput {
  return q === undefined
    ? {}
    : {
        OR: [
          {
            businessName: {
              contains: escapeLikePattern(q),
              mode: 'insensitive',
            },
          },
          { userId: { in: [...userIds] } },
        ],
      };
}

/** keysetAfter for an oldest-first list: the rows strictly after `cursor` in (createdAt, id) ascending. */
function keysetBefore(
  cursor: PageCursor | null,
): Prisma.FeedSellerApplicationWhereInput {
  return cursor === null
    ? {}
    : {
        createdAt: { gte: cursor.createdAt },
        OR: [
          { createdAt: { gt: cursor.createdAt } },
          { createdAt: cursor.createdAt, id: { gt: cursor.id } },
        ],
      };
}

/** A page from up to `limit + 1` rows; the cursor carries the last item's rank when there is one. */
function toRankedPage(
  rows: readonly Row[],
  limit: number,
  rankOf: (row: Row) => number | undefined,
): Page<FeedSellerApplicationRecord> {
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  const rank = last === undefined ? undefined : rankOf(last);
  return {
    items: items.map(toRecord),
    nextCursor:
      rows.length > limit && last !== undefined
        ? {
            createdAt: last.createdAt,
            id: last.id,
            ...(rank === undefined ? {} : { rank }),
          }
        : null,
  };
}

function toRecord(row: Row): FeedSellerApplicationRecord {
  return {
    ...FeedSellerApplicationMapper.toApplication(row),
    decidedBy: row.decidedBy,
  };
}
