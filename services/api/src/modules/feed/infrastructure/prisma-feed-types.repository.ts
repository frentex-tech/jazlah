import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { AdminFeedType } from '../domain/admin-feed-type.type';
import type { FeedType } from '../domain/feed-type.type';
import type { FeedTypeChanges } from '../domain/feed-type-changes.type';
import type { NewFeedType } from '../domain/new-feed-type.type';
import type { FeedTypesRepository } from '../domain/ports/feed-types.repository.port';
import { FeedTypeMapper } from './feed-type.mapper';

const ORDER = [{ sortOrder: 'asc' as const }, { nameAr: 'asc' as const }];

/** `FeedTypesRepository` on `feed_types`. */
@Injectable()
export class PrismaFeedTypesRepository implements FeedTypesRepository {
  constructor(private readonly db: DbContext) {}

  async listVisible(): Promise<FeedType[]> {
    const rows = await this.query(() =>
      this.db.client.feedType.findMany({
        where: { isHidden: false },
        orderBy: ORDER,
      }),
    );
    return rows.map((row) => FeedTypeMapper.toType(row));
  }

  async listForAdmin(
    includeHidden: boolean,
    now: Date,
  ): Promise<AdminFeedType[]> {
    const rows = await this.query(() =>
      this.db.client.feedType.findMany({
        where: includeHidden ? {} : { isHidden: false },
        orderBy: ORDER,
        include: liveListings(now),
      }),
    );
    return rows.map((row) => FeedTypeMapper.toAdminType(row));
  }

  async findByIds(ids: readonly string[]): Promise<FeedType[]> {
    if (ids.length === 0) return [];
    const rows = await this.query(() =>
      this.db.client.feedType.findMany({ where: { id: { in: [...ids] } } }),
    );
    return rows.map((row) => FeedTypeMapper.toType(row));
  }

  async findForAdmin(id: string, now: Date): Promise<AdminFeedType | null> {
    const row = await this.query(() =>
      this.db.client.feedType.findUnique({
        where: { id },
        include: liveListings(now),
      }),
    );
    return row === null ? null : FeedTypeMapper.toAdminType(row);
  }

  async lockForWrite(id: string): Promise<FeedType | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "feed_types" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    const row = await this.query(() =>
      this.db.client.feedType.findUnique({ where: { id } }),
    );
    return row === null ? null : FeedTypeMapper.toType(row);
  }

  // skipDuplicates: a taken code writes nothing instead of failing the transaction.
  async create(type: NewFeedType): Promise<FeedType | null> {
    const [row] = await this.query(() =>
      this.db.client.feedType.createManyAndReturn({
        data: [
          {
            code: type.code,
            nameAr: type.name.ar,
            nameEn: type.name.en,
            sortOrder: type.sortOrder,
          },
        ],
        skipDuplicates: true,
      }),
    );
    return row === undefined ? null : FeedTypeMapper.toType(row);
  }

  async update(id: string, changes: FeedTypeChanges): Promise<void> {
    await this.query(() =>
      this.db.client.feedType.update({
        where: { id },
        data: {
          nameAr: changes.name?.ar,
          nameEn: changes.name?.en,
          sortOrder: changes.sortOrder,
          isHidden: changes.isHidden,
        },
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

/** The count of the type's listings that are `active` and not expired at `now` (D-7). */
function liveListings(now: Date) {
  return {
    _count: {
      select: {
        listings: {
          where: { status: 'active' as const, expiresAt: { gt: now } },
        },
      },
    },
  };
}
