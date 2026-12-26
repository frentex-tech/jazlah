import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { BlockDirection } from '../domain/block-direction.type';
import type { UserBlockRepository } from '../domain/ports/user-block.repository.port';
import type { UserBlock } from '../domain/user-block.type';
import { toUserBlock } from './user-block.mapper';

/** `UserBlockRepository` on table `user_blocks`. */
@Injectable()
export class PrismaUserBlockRepository implements UserBlockRepository {
  constructor(private readonly db: DbContext) {}

  async find(blockerId: string, blockedId: string): Promise<UserBlock | null> {
    const row = await this.query(() =>
      this.db.client.userBlock.findUnique({
        where: { blockerId_blockedId: { blockerId, blockedId } },
      }),
    );
    return row === null ? null : toUserBlock(row);
  }

  /** An upsert that changes nothing on a repeat, so the first `createdAt` stays (ON CONFLICT). */
  async create(
    blockerId: string,
    blockedId: string,
    at: Date,
  ): Promise<UserBlock> {
    return toUserBlock(
      await this.query(() =>
        this.db.client.userBlock.upsert({
          where: { blockerId_blockedId: { blockerId, blockedId } },
          create: { blockerId, blockedId, createdAt: at },
          update: {},
        }),
      ),
    );
  }

  async remove(blockerId: string, blockedId: string): Promise<boolean> {
    const { count } = await this.query(() =>
      this.db.client.userBlock.deleteMany({ where: { blockerId, blockedId } }),
    );
    return count > 0;
  }

  async directions(
    viewerId: string,
    otherIds: readonly string[],
  ): Promise<ReadonlyMap<string, BlockDirection>> {
    const others = [...otherIds];
    const rows =
      others.length === 0
        ? []
        : await this.query(() =>
            this.db.client.userBlock.findMany({
              where: {
                OR: [
                  { blockerId: viewerId, blockedId: { in: others } },
                  { blockedId: viewerId, blockerId: { in: others } },
                ],
              },
              select: { blockerId: true, blockedId: true },
            }),
          );
    return new Map(
      others.map((other) => [
        other,
        {
          blockedByMe: rows.some(
            (row) => row.blockerId === viewerId && row.blockedId === other,
          ),
          blockedMe: rows.some(
            (row) => row.blockerId === other && row.blockedId === viewerId,
          ),
        },
      ]),
    );
  }

  async blockedIdsBy(blockerId: string): Promise<string[]> {
    // shortcut: every block of one user in one read (a person blocks a handful); cap or page it if lists ever grow past a few hundred.
    const rows = await this.query(() =>
      this.db.client.userBlock.findMany({
        where: { blockerId },
        select: { blockedId: true },
      }),
    );
    return rows.map((row) => row.blockedId);
  }

  async listBy(blockerId: string, page: PageRequest): Promise<Page<UserBlock>> {
    const rows = await this.query(() =>
      this.db.client.userBlock.findMany({
        where: { blockerId, ...keysetAfter(page.cursor) },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    const found = toPage(rows, page.limit);
    return {
      items: found.items.map(toUserBlock),
      nextCursor: found.nextCursor,
    };
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
