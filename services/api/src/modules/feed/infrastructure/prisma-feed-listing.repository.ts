import { Injectable } from '@nestjs/common';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import { Prisma } from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapConstraintViolation } from '@infra/database/map-constraint-violation';
import { pointFromLatLng } from '@infra/database/point-from-lat-lng';
import { roundedFeedPoint } from './rounded-feed-point';
import type { ExpiredFeedListing } from '../domain/expired-feed-listing.type';
import type { FeedListingBrowseQuery } from '../domain/feed-listing-browse-query.type';
import type { FeedListingBrowseRow } from '../domain/feed-listing-browse-row.type';
import type { FeedListingFields } from '../domain/feed-listing-fields.type';
import type { FeedListingStatus } from '../domain/feed-listing-status.type';
import type { FeedListing } from '../domain/feed-listing.type';
import type { FeedListingWrite } from '../domain/feed-listing-write.type';
import type { FeedLocation } from '../domain/feed-location.type';
import type { FeedListingRepository } from '../domain/ports/feed-listing.repository.port';
import type { FeedListingNotice } from '../domain/ports/feed-notices.port';
import { FEED_LISTING_BROWSE_ROW_SCHEMA } from './feed-listing-browse-row.schema';
import { FEED_LISTING_COUNT_ROW_SCHEMA } from './feed-listing-count-row.schema';
import { FEED_LISTING_DISTANCE_ROW_SCHEMA } from './feed-listing-distance-row.schema';
import { FEED_LISTING_INCLUDE } from './feed-listing-include.constants';
import { feedListingStatusWhere } from './feed-listing-status-where';
import { FeedListingMapper } from './feed-listing.mapper';
import { FEED_LISTING_NOTICE_ROW_SCHEMA } from './feed-listing-notice-row.schema';
import type { FeedListingRow } from './feed-listing-row.type';
import type { FeedListingSellerRow } from './feed-listing-seller-row.type';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `FeedListingRepository` on `feed_listings`; the point, distances and sorts other than `newest` through raw SQL (feed.md §9). */
@Injectable()
export class PrismaFeedListingRepository implements FeedListingRepository {
  constructor(private readonly db: DbContext) {}

  async findType(
    typeId: string,
  ): Promise<{ id: string; isHidden: boolean } | null> {
    return this.query(() =>
      this.db.client.feedType.findUnique({
        where: { id: typeId },
        select: { id: true, isHidden: true },
      }),
    );
  }

  async findById(id: string): Promise<FeedListing | null> {
    return (await this.findByIds([id]))[0] ?? null;
  }

  async findByIds(ids: readonly string[]): Promise<FeedListing[]> {
    // A context id from chat is not checked to be a uuid; an invalid one is no listing.
    const valid = ids.filter((id) => UUID.test(id));
    if (valid.length === 0) return [];
    const rows = await this.query(() =>
      this.db.client.feedListing.findMany({
        where: { id: { in: valid } },
        include: FEED_LISTING_INCLUDE,
      }),
    );
    return this.withSellers(rows);
  }

  async lockForWrite(id: string): Promise<FeedListing | null> {
    if (!UUID.test(id)) return null;
    await this.query(
      () =>
        this.db.client
          .$executeRaw`SELECT 1 FROM "feed_listings" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    return this.findById(id);
  }

  async lockSeller(sellerId: string): Promise<void> {
    const key = `feed-listing-seller:${sellerId}`;
    await this.query(
      () =>
        this.db.client
          .$queryRaw`SELECT 1 AS "locked" FROM pg_advisory_xact_lock(hashtext(${key}))`,
    );
  }

  async countLive(
    sellerId: string,
    now: Date,
    exceptId?: string,
  ): Promise<number> {
    return this.query(() =>
      this.db.client.feedListing.count({
        where: {
          sellerId,
          status: { in: ['active', 'paused'] },
          expiresAt: { gt: now },
          ...(exceptId === undefined ? {} : { id: { not: exceptId } }),
        },
      }),
    );
  }

  async mediaInUse(
    mediaIds: readonly string[],
    listingId: string | null,
  ): Promise<string[]> {
    const rows = await this.query(() =>
      this.db.client.feedListingImage.findMany({
        where: {
          mediaId: { in: [...mediaIds] },
          ...(listingId === null ? {} : { listingId: { not: listingId } }),
        },
        select: { mediaId: true },
      }),
    );
    return rows.map((row) => row.mediaId);
  }

  async create(
    sellerId: string,
    fields: FeedListingFields,
    expiresAt: Date,
  ): Promise<string> {
    const { imageMediaIds, typeId, ...rest } = fields;
    const row = await this.query(() =>
      this.db.client.feedListing.create({
        data: {
          ...rest,
          sellerId,
          typeId,
          expiresAt,
          images: {
            create: imageMediaIds.map((mediaId, position) => ({
              mediaId,
              position,
            })),
          },
        },
        select: { id: true },
      }),
    );
    return row.id;
  }

  async update(id: string, write: FeedListingWrite): Promise<void> {
    const { imageMediaIds, ...data } = write;
    if (imageMediaIds !== undefined) {
      await this.query(() =>
        this.db.client.feedListingImage.deleteMany({
          where: { listingId: id },
        }),
      );
    }
    await this.query(() =>
      this.db.client.feedListing.update({
        where: { id },
        data: {
          ...data,
          ...(imageMediaIds === undefined
            ? {}
            : {
                images: {
                  create: imageMediaIds.map((mediaId, position) => ({
                    mediaId,
                    position,
                  })),
                },
              }),
        },
        select: { id: true },
      }),
    );
  }

  async listMine(
    sellerId: string,
    status: Exclude<FeedListingStatus, 'deleted'> | undefined,
    page: PageRequest,
    now: Date,
  ): Promise<Page<FeedListing>> {
    const rows = await this.query(() =>
      this.db.client.feedListing.findMany({
        where: {
          sellerId,
          AND: [feedListingStatusWhere(status, now), keysetAfter(page.cursor)],
        },
        include: FEED_LISTING_INCLUDE,
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    const listings = await this.withSellers(rows);
    return toPage(listings, page.limit);
  }

  async browse(
    query: FeedListingBrowseQuery,
    now: Date,
  ): Promise<{ rows: FeedListingBrowseRow[]; totalCount: number }> {
    const near =
      query.near === undefined
        ? null
        : Prisma.sql`${pointFromLatLng(query.near.latitude, query.near.longitude)}::geography`;
    // shortcut: nearest sorts every match by ST_Distance from the rounded point (no GiST); index a stored rounded point and order by <-> near when the feed grows past a few thousand live posts.
    const distance =
      near === null
        ? Prisma.sql`NULL::double precision`
        : Prisma.sql`ST_Distance(${roundedFeedPoint('l')}, ${near})`;
    const sort = sortOf(query, distance);
    const filters = browseFilters(query, now);
    const after =
      query.after === null
        ? Prisma.empty
        : Prisma.sql`AND (${sort.expr}, l."id") ${sort.desc ? Prisma.sql`<` : Prisma.sql`>`} (${sort.value(query.after.sortValue)}, ${query.after.id}::uuid)`;
    const direction = sort.desc ? Prisma.sql`DESC` : Prisma.sql`ASC`;
    const [found, counted] = await this.query(() =>
      Promise.all([
        this.db.client.$queryRaw<unknown[]>`
          SELECT l."id"::text AS "id", ${sort.expr} AS "sortValue", ${distance} AS "distance"
          ${BROWSE_FROM}
          WHERE ${filters} ${after}
          ORDER BY ${sort.expr} ${direction}, l."id" ${direction}
          LIMIT ${query.limit + 1}`,
        this.db.client.$queryRaw<unknown[]>`
          SELECT count(*)::int AS "count" ${BROWSE_FROM} WHERE ${filters}`,
      ]),
    );
    const hits = found.map((row) => FEED_LISTING_BROWSE_ROW_SCHEMA.parse(row));
    const listings = new Map(
      (await this.findByIds(hits.map((hit) => hit.id))).map((listing) => [
        listing.id,
        listing,
      ]),
    );
    return {
      rows: hits.flatMap((hit) => {
        const listing = listings.get(hit.id);
        return listing === undefined
          ? []
          : [
              {
                listing,
                distanceMeters: hit.distance,
                sortValue:
                  hit.sortValue instanceof Date
                    ? hit.sortValue.toISOString()
                    : hit.sortValue,
              },
            ];
      }),
      totalCount: FEED_LISTING_COUNT_ROW_SCHEMA.parse(counted[0]).count,
    };
  }

  async distanceTo(id: string, near: FeedLocation): Promise<number | null> {
    if (!UUID.test(id)) return null;
    const rows = await this.query(
      () =>
        this.db.client.$queryRaw<unknown[]>`
          SELECT ST_Distance(${roundedFeedPoint('l')}, ${pointFromLatLng(near.latitude, near.longitude)}::geography) AS "distance"
          FROM "feed_listings" l WHERE l."id" = ${id}::uuid`,
    );
    return rows[0] === undefined
      ? null
      : FEED_LISTING_DISTANCE_ROW_SCHEMA.parse(rows[0]).distance;
  }

  async addView(id: string): Promise<void> {
    // Raw, so the count leaves `updated_at` alone.
    await this.query(
      () =>
        this.db.client
          .$executeRaw`UPDATE "feed_listings" SET "views_count" = "views_count" + 1 WHERE "id" = ${id}::uuid`,
    );
  }

  async expireDue(now: Date, limit: number): Promise<ExpiredFeedListing[]> {
    const rows = await this.query(
      () =>
        this.db.client.$queryRaw<unknown[]>`
          WITH due AS (
            SELECT "id", "status"::text AS "previous" FROM "feed_listings"
            WHERE "status" IN ('active', 'paused') AND "expires_at" <= ${now}::timestamptz
            ORDER BY "expires_at", "id"
            LIMIT ${limit}
            FOR UPDATE SKIP LOCKED
          )
          UPDATE "feed_listings" l
          SET "status" = 'expired', "updated_at" = ${now}::timestamptz
          FROM due WHERE l."id" = due."id"
          RETURNING l."id"::text AS "listingId", l."seller_id"::text AS "sellerId",
                    l."title", l."expires_at" AS "expiresAt", due."previous"`,
    );
    return rows.map((raw) => {
      const { previous, ...notice } = FEED_LISTING_NOTICE_ROW_SCHEMA.parse(raw);
      return { ...notice, wasActive: previous === 'active' };
    });
  }

  async claimExpiringSoon(
    now: Date,
    hours: number,
    limit: number,
  ): Promise<FeedListingNotice[]> {
    const rows = await this.query(
      () =>
        this.db.client.$queryRaw<unknown[]>`
          WITH due AS (
            SELECT "id" FROM "feed_listings"
            WHERE "status" = 'active'
              AND "expires_at" > ${now}::timestamptz
              AND "expires_at" - make_interval(hours => ${hours}::int) <= ${now}::timestamptz
              AND "expiring_notice_for" IS DISTINCT FROM "expires_at"
            ORDER BY "expires_at", "id"
            LIMIT ${limit}
            FOR UPDATE SKIP LOCKED
          )
          UPDATE "feed_listings" l SET "expiring_notice_for" = l."expires_at"
          FROM due WHERE l."id" = due."id"
          RETURNING l."id"::text AS "listingId", l."seller_id"::text AS "sellerId",
                    l."title", l."expires_at" AS "expiresAt"`,
    );
    return rows.map((raw) => {
      const row = FEED_LISTING_NOTICE_ROW_SCHEMA.parse(raw);
      return {
        listingId: row.listingId,
        sellerId: row.sellerId,
        title: row.title,
        expiresAt: row.expiresAt,
      };
    });
  }

  /** Listings with their seller's latest approved application, in the rows' order. */
  private async withSellers(rows: FeedListingRow[]): Promise<FeedListing[]> {
    const sellerIds = [...new Set(rows.map((row) => row.sellerId))];
    const sellers: FeedListingSellerRow[] =
      sellerIds.length === 0
        ? []
        : await this.query(() =>
            this.db.client.feedSellerApplication.findMany({
              where: { userId: { in: sellerIds }, status: 'approved' },
              orderBy: [{ decidedAt: 'desc' }, { createdAt: 'desc' }],
              distinct: ['userId'],
              select: {
                userId: true,
                businessName: true,
                city: true,
                decidedAt: true,
              },
            }),
          );
    const bySeller = new Map(sellers.map((seller) => [seller.userId, seller]));
    return rows.map((row) =>
      FeedListingMapper.toListing(row, bySeller.get(row.sellerId)),
    );
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      // Two writes racing past mediaInUse with one image: the same answer as the check.
      mapConstraintViolation(error, {
        feed_listing_images_media_id_key: ErrorCode.MEDIA_NOT_FOUND,
      });
    }
  }
}

/**
 * The tables the public listings read: the type, the seller's account (O-6: a disabled,
 * deleted or feed-banned seller's listings leave browse and `totalCount`), and the seller's latest
 * approved application, for `q`.
 */
const BROWSE_FROM = Prisma.sql`
  FROM "feed_listings" l
  JOIN "feed_types" t ON t."id" = l."type_id"
  JOIN "users" u ON u."id" = l."seller_id"
    AND u."disabled_at" IS NULL AND u."deleted_at" IS NULL
    AND u."feed_banned" = false
  LEFT JOIN LATERAL (
    SELECT a."business_name" FROM "feed_seller_applications" a
    WHERE a."user_id" = l."seller_id" AND a."status" = 'approved'
    ORDER BY a."decided_at" DESC NULLS LAST, a."created_at" DESC
    LIMIT 1
  ) s ON TRUE`;

/** The live listings matching the query's filters (feed.md §4.1). */
function browseFilters(query: FeedListingBrowseQuery, now: Date): Prisma.Sql {
  const parts = [
    Prisma.sql`l."status" = 'active' AND l."expires_at" > ${now}::timestamptz`,
  ];
  if (query.typeId !== undefined)
    parts.push(Prisma.sql`l."type_id" = ${query.typeId}::uuid`);
  if (query.hiddenUserIds !== undefined && query.hiddenUserIds.length > 0)
    parts.push(
      Prisma.sql`l."seller_id" <> ALL(${[...query.hiddenUserIds]}::uuid[])`,
    );
  if (query.city !== undefined)
    parts.push(Prisma.sql`l."city" = ${query.city}`);
  if (query.priceMin !== undefined)
    parts.push(Prisma.sql`l."price_halalas_per_unit" >= ${query.priceMin}`);
  if (query.priceMax !== undefined)
    parts.push(Prisma.sql`l."price_halalas_per_unit" <= ${query.priceMax}`);
  if (query.deliveryAvailable === true)
    parts.push(Prisma.sql`l."delivery_available"`);
  if (query.q !== undefined) {
    const pattern = `%${query.q.replace(/[\\%_]/g, '\\$&')}%`;
    parts.push(Prisma.sql`(l."title" ILIKE ${pattern} OR l."description" ILIKE ${pattern}
      OR t."name_ar" ILIKE ${pattern} OR t."name_en" ILIKE ${pattern}
      OR s."business_name" ILIKE ${pattern})`);
  }
  return Prisma.join(parts, ' AND ');
}

/** The sort's expression and direction, and how a cursor's value is bound against it; ties break by id the same way. */
function sortOf(
  query: FeedListingBrowseQuery,
  distance: Prisma.Sql,
): {
  expr: Prisma.Sql;
  desc: boolean;
  value: (sortValue: string | number) => Prisma.Sql;
} {
  switch (query.sort) {
    case 'newest':
      return {
        expr: Prisma.sql`l."created_at"`,
        desc: true,
        value: (v) => Prisma.sql`${String(v)}::timestamptz`,
      };
    case 'nearest':
      return {
        expr: distance,
        desc: false,
        value: (v) => Prisma.sql`${Number(v)}::double precision`,
      };
    case 'price_asc':
    case 'price_desc':
      return {
        expr: Prisma.sql`l."price_halalas_per_unit"`,
        desc: query.sort === 'price_desc',
        value: (v) => Prisma.sql`${Number(v)}::int`,
      };
  }
}
