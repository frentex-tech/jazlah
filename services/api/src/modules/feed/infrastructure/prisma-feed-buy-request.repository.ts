import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import { Prisma } from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { pointFromLatLng } from '@infra/database/point-from-lat-lng';
import { roundedFeedPoint } from './rounded-feed-point';
import type { FeedBuyRequestBoardPage } from '../domain/feed-buy-request-board-page.type';
import type { FeedBuyRequestBoardQuery } from '../domain/feed-buy-request-board-query.type';
import type { FeedBuyRequestFields } from '../domain/feed-buy-request-fields.type';
import type { FeedBuyRequestStatus } from '../domain/feed-buy-request-status.type';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import { FEED_NO_DISTANCE } from '../domain/feed-no-distance.constants';
import type { FeedTypeRef } from '../domain/feed-type-ref.type';
import type { NewFeedBuyRequest } from '../domain/new-feed-buy-request.type';
import type { FeedBuyRequestRepository } from '../domain/ports/feed-buy-request.repository.port';
import { FEED_BUY_REQUEST_BOARD_ROW_SCHEMA } from './feed-buy-request-board-row.schema';
import { FEED_BUY_REQUEST_INCLUDE } from './feed-buy-request-include.constants';
import { feedBuyRequestStatusWhere } from './feed-buy-request-status-where';
import { FeedBuyRequestMapper } from './feed-buy-request.mapper';
import { FEED_LISTING_COUNT_ROW_SCHEMA } from './feed-listing-count-row.schema';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `FeedBuyRequestRepository` on `feed_buy_requests` and `feed_buy_request_responses`; distances through raw SQL (feed.md §9). */
@Injectable()
export class PrismaFeedBuyRequestRepository implements FeedBuyRequestRepository {
  constructor(private readonly db: DbContext) {}

  async typeOf(
    typeId: string,
  ): Promise<(FeedTypeRef & { isHidden: boolean }) | null> {
    const row = await this.query(() =>
      this.db.client.feedType.findUnique({ where: { id: typeId } }),
    );
    return row === null
      ? null
      : {
          id: row.id,
          code: row.code,
          name: { ar: row.nameAr, en: row.nameEn },
          isHidden: row.isHidden,
        };
  }

  async lockRequester(requesterId: string): Promise<void> {
    const key = `feed-buy-request-requester:${requesterId}`;
    await this.query(
      () =>
        this.db.client
          .$queryRaw`SELECT 1 AS "locked" FROM pg_advisory_xact_lock(hashtext(${key}))`,
    );
  }

  countOpen(requesterId: string, now: Date): Promise<number> {
    return this.query(() =>
      this.db.client.feedBuyRequest.count({
        where: { requesterId, status: 'open', expiresAt: { gt: now } },
      }),
    );
  }

  async create(request: NewFeedBuyRequest): Promise<string> {
    const row = await this.query(() =>
      this.db.client.feedBuyRequest.create({
        data: {
          ...FeedBuyRequestMapper.toColumns(request),
          requesterId: request.requesterId,
          status: 'open',
          expiresAt: request.expiresAt,
          createdAt: request.createdAt,
        },
        select: { id: true },
      }),
    );
    return row.id;
  }

  async findById(id: string): Promise<FeedBuyRequest | null> {
    return (await this.findMany([id]))[0] ?? null;
  }

  async findMany(ids: readonly string[]): Promise<FeedBuyRequest[]> {
    // A context id from chat is not checked to be a uuid; an invalid one is no request.
    const valid = ids.filter((id) => UUID.test(id));
    if (valid.length === 0) return [];
    const rows = await this.query(() =>
      this.db.client.feedBuyRequest.findMany({
        where: { id: { in: valid } },
        include: FEED_BUY_REQUEST_INCLUDE,
      }),
    );
    return rows.map((row) => FeedBuyRequestMapper.toRequest(row));
  }

  async lockById(id: string): Promise<FeedBuyRequest | null> {
    if (!UUID.test(id)) return null;
    await this.query(
      () =>
        this.db.client
          .$executeRaw`SELECT 1 FROM "feed_buy_requests" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    return this.findById(id);
  }

  async update(
    id: string,
    fields: FeedBuyRequestFields,
    expiresAt: Date,
  ): Promise<void> {
    await this.query(() =>
      this.db.client.feedBuyRequest.update({
        where: { id },
        data: { ...FeedBuyRequestMapper.toColumns(fields), expiresAt },
        select: { id: true },
      }),
    );
  }

  async setStatus(id: string, status: FeedBuyRequestStatus): Promise<void> {
    await this.query(() =>
      this.db.client.feedBuyRequest.update({
        where: { id },
        data: { status },
        select: { id: true },
      }),
    );
  }

  async listForRequester(
    requesterId: string,
    status: FeedBuyRequestStatus | null,
    page: PageRequest,
    now: Date,
  ): Promise<Page<FeedBuyRequest>> {
    const rows = await this.query(() =>
      this.db.client.feedBuyRequest.findMany({
        where: {
          requesterId,
          AND: [
            feedBuyRequestStatusWhere(status, now),
            keysetAfter(page.cursor),
          ],
        },
        include: FEED_BUY_REQUEST_INCLUDE,
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    return toPage(
      rows.map((row) => FeedBuyRequestMapper.toRequest(row)),
      page.limit,
    );
  }

  async board(
    query: FeedBuyRequestBoardQuery,
    now: Date,
  ): Promise<FeedBuyRequestBoardPage> {
    // shortcut: nearest sorts every match by ST_Distance from the rounded point (no GiST); index a stored rounded point and order by <-> near when the feed grows past a few thousand live posts.
    const distance =
      query.near === null
        ? Prisma.sql`NULL::double precision`
        : Prisma.sql`ST_Distance(${roundedFeedPoint('r')}, ${pointFromLatLng(query.near.latitude, query.near.longitude)}::geography)`;
    const filters = boardFilters(query, now);
    const after = afterOf(query, distance);
    const order =
      query.sort === 'newest'
        ? Prisma.sql`r."created_at" DESC, r."id" DESC`
        : Prisma.sql`${distance} ASC NULLS LAST, r."id" ASC`;
    const [found, counted] = await this.query(() =>
      Promise.all([
        this.db.client.$queryRaw<unknown[]>`
          SELECT r."id"::text AS "id", ${distance} AS "distance"
          ${BOARD_FROM}
          WHERE ${filters} ${after}
          ORDER BY ${order}
          LIMIT ${query.limit + 1}`,
        this.db.client.$queryRaw<unknown[]>`
          SELECT count(*)::int AS "count" ${BOARD_FROM} WHERE ${filters}`,
      ]),
    );
    const hits = found
      .map((row) => FEED_BUY_REQUEST_BOARD_ROW_SCHEMA.parse(row))
      .slice(0, query.limit);
    const requests = new Map(
      (await this.findMany(hits.map((hit) => hit.id))).map((request) => [
        request.id,
        request,
      ]),
    );
    return {
      rows: hits.flatMap((hit) => {
        const request = requests.get(hit.id);
        return request === undefined
          ? []
          : [{ request, distanceM: hit.distance }];
      }),
      hasMore: found.length > query.limit,
      totalCount: FEED_LISTING_COUNT_ROW_SCHEMA.parse(counted[0]).count,
    };
  }

  async hasResponded(requestId: string, sellerId: string): Promise<boolean> {
    const row = await this.query(() =>
      this.db.client.feedBuyRequestResponse.findUnique({
        where: { requestId_sellerId: { requestId, sellerId } },
        select: { requestId: true },
      }),
    );
    return row !== null;
  }

  async recordResponse(
    requestId: string,
    sellerId: string,
    at: Date,
  ): Promise<boolean> {
    const inserted = await this.query(
      () =>
        this.db.client.$executeRaw`
          INSERT INTO "feed_buy_request_responses" ("request_id", "seller_id", "created_at")
          VALUES (${requestId}::uuid, ${sellerId}::uuid, ${at}::timestamptz)
          ON CONFLICT DO NOTHING`,
    );
    return inserted === 1;
  }

  async expireDue(now: Date, batch: number): Promise<number> {
    return this.query(
      () =>
        this.db.client.$executeRaw`
          WITH due AS (
            SELECT "id" FROM "feed_buy_requests"
            WHERE "status" = 'open' AND "expires_at" <= ${now}::timestamptz
            ORDER BY "expires_at", "id"
            LIMIT ${batch}
            FOR UPDATE SKIP LOCKED
          )
          UPDATE "feed_buy_requests" r
          SET "status" = 'expired', "updated_at" = ${now}::timestamptz
          FROM due WHERE r."id" = due."id"`,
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

/** The board's rows with their requester, whose account must be live (O-6). */
const BOARD_FROM = Prisma.sql`
  FROM "feed_buy_requests" r
  JOIN "users" u ON u."id" = r."requester_id"`;

/** The open requests of live requesters matching the board's filters (feed.md §4.1). */
function boardFilters(query: FeedBuyRequestBoardQuery, now: Date): Prisma.Sql {
  const parts = [
    Prisma.sql`r."status" = 'open' AND r."expires_at" > ${now}::timestamptz`,
    Prisma.sql`u."disabled_at" IS NULL AND u."deleted_at" IS NULL AND u."feed_banned" = false`,
  ];
  if (query.typeId !== null)
    parts.push(Prisma.sql`r."type_id" = ${query.typeId}::uuid`);
  if (query.hiddenUserIds !== undefined && query.hiddenUserIds.length > 0)
    parts.push(
      Prisma.sql`r."requester_id" <> ALL(${[...query.hiddenUserIds]}::uuid[])`,
    );
  if (query.city !== null) parts.push(Prisma.sql`r."city" = ${query.city}`);
  return Prisma.join(parts, ' AND ');
}

/** The rows strictly after the previous page's last (`nearest`: distance ascending, no location last, then id). */
function afterOf(
  query: FeedBuyRequestBoardQuery,
  distance: Prisma.Sql,
): Prisma.Sql {
  const { after } = query;
  if (after === null) return Prisma.empty;
  if (query.sort === 'newest') {
    return Prisma.sql`AND (r."created_at", r."id") < (${new Date(String(after.sortValue))}::timestamptz, ${after.id}::uuid)`;
  }
  const metres = Number(after.sortValue);
  return metres === FEED_NO_DISTANCE
    ? Prisma.sql`AND ${distance} IS NULL AND r."id" > ${after.id}::uuid`
    : Prisma.sql`AND (${distance} > ${metres}::double precision
        OR (${distance} = ${metres}::double precision AND r."id" > ${after.id}::uuid)
        OR ${distance} IS NULL)`;
}
