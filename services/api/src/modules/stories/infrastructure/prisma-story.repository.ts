import { Injectable } from '@nestjs/common';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapConstraintViolation } from '@infra/database/map-constraint-violation';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { NewStory } from '../domain/new-story.type';
import type { StoryRepository } from '../domain/ports/story.repository.port';
import type { StoryListFilter } from '../domain/story-list-filter.type';
import type { StoryReview } from '../domain/story-review.type';
import type { Story } from '../domain/story.type';
import type { StoryAuthorType } from '../domain/story-author-type.type';
import type { StoryCounts } from '../domain/story-counts.type';
import type { StoryStatus } from '../domain/story-status.type';
import { STORY_STATUSES } from '../domain/story-statuses.constants';
import { toStory, toStoryColumns } from './story.mapper';

/** The unique constraints a write can hit, by name (database.md 17a). */
const ONE_PER_ORDER = {
  stories_order_id_key: ErrorCode.STORY_ALREADY_EXISTS,
} as const;

/** `StoryRepository` on table `stories`. */
@Injectable()
export class PrismaStoryRepository implements StoryRepository {
  constructor(private readonly db: DbContext) {}

  async list(filter: StoryListFilter, page: PageRequest): Promise<Page<Story>> {
    const rows = await this.query(() =>
      this.db.client.story.findMany({
        where: {
          ...keysetAfter(page.cursor),
          // Under AND, so they never meet the OR of keysetAfter.
          AND: [
            filter.userId === undefined ? {} : { userId: filter.userId },
            filter.vendorId === undefined ? {} : { vendorId: filter.vendorId },
            filter.status === undefined ? {} : { status: filter.status },
            filter.authorTypes === undefined
              ? {}
              : { authorType: { in: [...filter.authorTypes] } },
            filter.liveAt === undefined
              ? {}
              : { status: 'approved', expiresAt: { gt: filter.liveAt } },
            filter.expiredAt === undefined
              ? {}
              : { status: 'approved', expiresAt: { lte: filter.expiredAt } },
          ],
        },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    const found = toPage(rows, page.limit);
    return { items: found.items.map(toStory), nextCursor: found.nextCursor };
  }

  async hasActiveVendorStoryOn(mediaId: string, now: Date): Promise<boolean> {
    const count = await this.query(() =>
      this.db.client.story.count({
        where: {
          mediaId,
          authorType: 'vendor',
          OR: [
            { status: 'pending' },
            { status: 'approved', expiresAt: { gt: now } },
          ],
        },
      }),
    );
    return count > 0;
  }

  async findById(id: string): Promise<Story | null> {
    const row = await this.query(() =>
      this.db.client.story.findUnique({ where: { id } }),
    );
    return row === null ? null : toStory(row);
  }

  async findByOrder(orderId: string): Promise<Story | null> {
    const row = await this.query(() =>
      this.db.client.story.findUnique({ where: { orderId } }),
    );
    return row === null ? null : toStory(row);
  }

  async lockById(id: string): Promise<Story | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "stories" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    return this.findById(id);
  }

  async create(story: NewStory): Promise<Story> {
    try {
      return toStory(
        await this.db.client.story.create({ data: toStoryColumns(story) }),
      );
    } catch (error) {
      mapConstraintViolation(error, ONE_PER_ORDER);
    }
  }

  async review(id: string, review: StoryReview): Promise<void> {
    await this.query(() =>
      this.db.client.story.update({ where: { id }, data: review }),
    );
  }

  async live(
    now: Date,
    authorTypes: readonly StoryAuthorType[],
    limit: number,
  ): Promise<Story[]> {
    const rows = await this.query(() =>
      this.db.client.story.findMany({
        where: {
          status: 'approved',
          expiresAt: { gt: now },
          authorType: { in: [...authorTypes] },
        },
        orderBy: [...KEYSET_ORDER],
        take: limit,
      }),
    );
    return rows.map(toStory);
  }

  async addView(id: string, now: Date): Promise<boolean> {
    const { count } = await this.query(() =>
      this.db.client.story.updateMany({
        where: { id, status: 'approved', expiresAt: { gt: now } },
        data: { viewCount: { increment: 1 } },
      }),
    );
    return count === 1;
  }

  async counts(now: Date): Promise<StoryCounts> {
    const [rows, expired] = await this.query(() =>
      Promise.all([
        this.db.client.story.groupBy({
          by: ['status'],
          _count: { _all: true },
        }),
        this.db.client.story.count({
          where: { status: 'approved', expiresAt: { lte: now } },
        }),
      ]),
    );
    const counts = Object.fromEntries(
      STORY_STATUSES.map((status) => [status, 0]),
    ) as Record<StoryStatus, number>;
    for (const row of rows) counts[row.status] = row._count._all;
    return { ...counts, approved: counts.approved - expired, expired };
  }

  publishedSince(since: Date): Promise<number> {
    return this.query(() =>
      this.db.client.story.count({ where: { publishedAt: { gte: since } } }),
    );
  }

  async averageReviewMinutesSince(since: Date): Promise<number | null> {
    const [row] = await this.query(
      () => this.db.client.$queryRaw<{ minutes: number | null }[]>`
        SELECT (avg(extract(epoch FROM "reviewed_at" - "created_at")) / 60)::float8 AS "minutes"
        FROM "stories"
        WHERE "status" IN ('approved', 'rejected')
          AND "author_type" <> 'platform'
          AND "reviewed_at" >= ${since}`,
    );
    return row?.minutes ?? null;
  }

  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
