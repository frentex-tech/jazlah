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
import { toStory } from './story.mapper';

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
            filter.status === undefined ? {} : { status: filter.status },
          ],
        },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    const found = toPage(rows, page.limit);
    return { items: found.items.map(toStory), nextCursor: found.nextCursor };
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
      return toStory(await this.db.client.story.create({ data: story }));
    } catch (error) {
      mapConstraintViolation(error, ONE_PER_ORDER);
    }
  }

  async review(id: string, review: StoryReview): Promise<void> {
    await this.query(() =>
      this.db.client.story.update({ where: { id }, data: review }),
    );
  }

  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
