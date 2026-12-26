import type { UserBlock as UserBlockRow } from '@infra/database/generated/prisma/client';
import type { UserBlock } from '../domain/user-block.type';

/** A `user_blocks` row as the entity. */
export function toUserBlock(row: UserBlockRow): UserBlock {
  return {
    id: row.id,
    blockerId: row.blockerId,
    blockedId: row.blockedId,
    createdAt: row.createdAt,
  };
}
