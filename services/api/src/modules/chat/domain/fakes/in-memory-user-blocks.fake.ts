import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { BlockDirection } from '../block-direction.type';
import type { UserBlockRepository } from '../ports/user-block.repository.port';
import type { UserBlock } from '../user-block.type';

/** UserBlockRepository in memory (unit tests only). */
export class InMemoryUserBlocks implements UserBlockRepository {
  rows: UserBlock[] = [];
  private next = 1;

  find(blockerId: string, blockedId: string): Promise<UserBlock | null> {
    return Promise.resolve(
      this.rows.find(
        (row) => row.blockerId === blockerId && row.blockedId === blockedId,
      ) ?? null,
    );
  }

  async create(
    blockerId: string,
    blockedId: string,
    at: Date,
  ): Promise<UserBlock> {
    const existing = await this.find(blockerId, blockedId);
    if (existing !== null) return existing;
    const row = {
      id: `block-${this.next++}`,
      blockerId,
      blockedId,
      createdAt: at,
    };
    this.rows.push(row);
    return row;
  }

  remove(blockerId: string, blockedId: string): Promise<boolean> {
    const before = this.rows.length;
    this.rows = this.rows.filter(
      (row) => !(row.blockerId === blockerId && row.blockedId === blockedId),
    );
    return Promise.resolve(this.rows.length < before);
  }

  directions(
    viewerId: string,
    otherIds: readonly string[],
  ): Promise<ReadonlyMap<string, BlockDirection>> {
    const has = (blocker: string, blocked: string) =>
      this.rows.some(
        (row) => row.blockerId === blocker && row.blockedId === blocked,
      );
    return Promise.resolve(
      new Map(
        otherIds.map((other) => [
          other,
          {
            blockedByMe: has(viewerId, other),
            blockedMe: has(other, viewerId),
          },
        ]),
      ),
    );
  }

  blockedIdsBy(blockerId: string): Promise<string[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => row.blockerId === blockerId)
        .map((row) => row.blockedId),
    );
  }

  listBy(blockerId: string, page: PageRequest): Promise<Page<UserBlock>> {
    return Promise.resolve(
      keysetPage(
        this.rows.filter((row) => row.blockerId === blockerId),
        page,
      ),
    );
  }
}
