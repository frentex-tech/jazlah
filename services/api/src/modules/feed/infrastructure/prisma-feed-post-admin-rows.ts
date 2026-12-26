import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { escapeLikePattern } from '@common/text/escape-like-pattern';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { AdminFeedBuyRequestFilter } from '../domain/admin-feed-buy-request-filter.type';
import type { AdminFeedListingFilter } from '../domain/admin-feed-listing-filter.type';
import type { FeedPostAdminRow } from '../domain/feed-post-admin-row.type';
import type { FeedPostRef } from '../domain/feed-post-ref.type';
import type { FeedPostAdminRows } from '../domain/ports/feed-post-admin-rows.port';
import { feedBuyRequestStatusWhere } from './feed-buy-request-status-where';
import { feedListingStatusWhere } from './feed-listing-status-where';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ROW = {
  id: true,
  createdAt: true,
  removedAt: true,
  removedBy: true,
} as const;

type Common = Readonly<{
  typeId?: string;
  city?: string;
  from?: string;
  to?: string;
  ids?: readonly string[];
}>;

/** `FeedPostAdminRows` on `feed_listings` and `feed_buy_requests` (moderation.md §5.3). */
/** A removed listing, or a feed-banned seller's (the third tab, moderation.md §5.3). */
const REMOVED_OR_BANNED: Prisma.FeedListingWhereInput = {
  OR: [{ status: 'removed' }, { seller: { feedBanned: true } }],
};

@Injectable()
export class PrismaFeedPostAdminRows implements FeedPostAdminRows {
  constructor(private readonly db: DbContext) {}

  async listings(
    filter: AdminFeedListingFilter,
    page: PageRequest,
    now: Date,
  ): Promise<Page<FeedPostAdminRow>> {
    const and: Prisma.FeedListingWhereInput[] = [
      { status: { not: 'deleted' } },
      ...commonWhere(filter),
      keysetAfter(page.cursor),
    ];
    if (filter.statuses !== undefined)
      and.push({
        OR: filter.statuses.map((status) =>
          feedListingStatusWhere(status, now),
        ),
      });
    if (filter.removedOrBanned === true) and.push(REMOVED_OR_BANNED);
    if (filter.sellerBanned !== undefined)
      and.push({ seller: { feedBanned: filter.sellerBanned } });
    if (filter.q !== undefined) {
      const contains = escapeLikePattern(filter.q);
      const named = await this.query(() =>
        this.db.client.feedSellerApplication.findMany({
          where: {
            status: 'approved',
            businessName: { contains, mode: 'insensitive' },
          },
          select: { userId: true },
          distinct: ['userId'],
        }),
      );
      and.push({
        OR: [
          { title: { contains, mode: 'insensitive' } },
          { sellerId: { in: named.map((row) => row.userId) } },
        ],
      });
    }
    const rows = await this.query(() =>
      this.db.client.feedListing.findMany({
        where: { AND: and },
        select: ROW,
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    return toPage(rows, page.limit);
  }

  async buyRequests(
    filter: AdminFeedBuyRequestFilter,
    qOwnerIds: readonly string[],
    page: PageRequest,
    now: Date,
  ): Promise<Page<FeedPostAdminRow>> {
    const and: Prisma.FeedBuyRequestWhereInput[] = [
      ...commonWhere(filter),
      keysetAfter(page.cursor),
    ];
    if (filter.statuses !== undefined)
      and.push({
        OR: filter.statuses.map((status) =>
          feedBuyRequestStatusWhere(status, now),
        ),
      });
    if (filter.ownerBanned !== undefined)
      and.push({ requester: { feedBanned: filter.ownerBanned } });
    if (filter.q !== undefined)
      and.push({
        OR: [
          {
            notes: {
              contains: escapeLikePattern(filter.q),
              mode: 'insensitive',
            },
          },
          { requesterId: { in: [...qOwnerIds] } },
        ],
      });
    const rows = await this.query(() =>
      this.db.client.feedBuyRequest.findMany({
        where: { AND: and },
        select: ROW,
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    return toPage(rows, page.limit);
  }

  async listingCounts(now: Date): Promise<ReadonlyMap<string, number>> {
    const [stored, lapsed] = await this.query(() =>
      Promise.all([
        this.db.client.feedListing.groupBy({
          by: ['status'],
          where: { status: { not: 'deleted' } },
          _count: { _all: true },
        }),
        this.db.client.feedListing.groupBy({
          by: ['status'],
          where: {
            status: { in: ['active', 'paused'] },
            expiresAt: { lte: now },
          },
          _count: { _all: true },
        }),
      ]),
    );
    return asOfNow(stored, lapsed);
  }

  /** Listings removed or of a feed-banned seller (moderation.md §5.3 `removedOrBanned`). */
  removedOrBannedCount(): Promise<number> {
    return this.query(() =>
      this.db.client.feedListing.count({
        where: { AND: [{ status: { not: 'deleted' } }, REMOVED_OR_BANNED] },
      }),
    );
  }

  async buyRequestCounts(now: Date): Promise<ReadonlyMap<string, number>> {
    const [stored, lapsed] = await this.query(() =>
      Promise.all([
        this.db.client.feedBuyRequest.groupBy({
          by: ['status'],
          _count: { _all: true },
        }),
        this.db.client.feedBuyRequest.groupBy({
          by: ['status'],
          where: { status: 'open', expiresAt: { lte: now } },
          _count: { _all: true },
        }),
      ]),
    );
    return asOfNow(stored, lapsed);
  }

  async postsInCity(city: string): Promise<FeedPostRef[]> {
    const [listings, requests] = await this.query(() =>
      Promise.all([
        this.db.client.feedListing.findMany({
          where: { city },
          select: { id: true },
        }),
        this.db.client.feedBuyRequest.findMany({
          where: { city },
          select: { id: true },
        }),
      ]),
    );
    return [
      ...listings.map(({ id }) => ({ type: 'feed_listing' as const, id })),
      ...requests.map(({ id }) => ({ type: 'feed_buy_request' as const, id })),
    ];
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

/** The filters both lists share; a non-uuid id or type matches nothing. */
function commonWhere(filter: Common): {
  id?: { in: string[] };
  typeId?: string | { in: never[] };
  city?: string;
  createdAt?: { gte?: Date; lt?: Date };
}[] {
  const where: ReturnType<typeof commonWhere> = [];
  if (filter.ids !== undefined)
    where.push({ id: { in: filter.ids.filter((id) => UUID.test(id)) } });
  if (filter.typeId !== undefined)
    where.push({
      typeId: UUID.test(filter.typeId) ? filter.typeId : { in: [] },
    });
  if (filter.city !== undefined) where.push({ city: filter.city });
  if (filter.from !== undefined)
    where.push({ createdAt: { gte: RiyadhCalendar.startOf(filter.from) } });
  if (filter.to !== undefined)
    where.push({
      createdAt: {
        lt: RiyadhCalendar.startOf(RiyadhCalendar.addDays(filter.to, 1)),
      },
    });
  return where;
}

/** D-7: the stored counts with the lapsed `active`/`paused`/`open` rows moved to `expired`. */
function asOfNow(
  stored: readonly Readonly<{ status: string; _count: { _all: number } }>[],
  lapsed: readonly Readonly<{ status: string; _count: { _all: number } }>[],
): ReadonlyMap<string, number> {
  const counts = new Map(
    stored.map((group) => [group.status, group._count._all]),
  );
  for (const group of lapsed) {
    const n = group._count._all;
    counts.set(group.status, (counts.get(group.status) ?? 0) - n);
    counts.set('expired', (counts.get('expired') ?? 0) + n);
  }
  return counts;
}
