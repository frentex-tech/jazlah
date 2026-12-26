import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { BlockDirection } from '../block-direction.type';
import type { UserBlock } from '../user-block.type';

/** Injection token of the UserBlockRepository port. */
export const USER_BLOCKS = Symbol('USER_BLOCKS');

/** The blocks between users (table `user_blocks`). */
export interface UserBlockRepository {
  find(blockerId: string, blockedId: string): Promise<UserBlock | null>;

  /** Adds the block, or returns the one there (its first `createdAt`). */
  create(blockerId: string, blockedId: string, at: Date): Promise<UserBlock>;

  /** Removes `blockerId`'s block only; whether one was there. */
  remove(blockerId: string, blockedId: string): Promise<boolean>;

  /** The block direction between `viewerId` and each of `otherIds`, by other id (every id present). */
  directions(
    viewerId: string,
    otherIds: readonly string[],
  ): Promise<ReadonlyMap<string, BlockDirection>>;

  /** Every user `blockerId` blocked (ids only), for feed lists that leave them out. */
  blockedIdsBy(blockerId: string): Promise<string[]>;

  /** The users `blockerId` blocked, newest first. */
  listBy(blockerId: string, page: PageRequest): Promise<Page<UserBlock>>;
}
