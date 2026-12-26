import { Inject, Injectable } from '@nestjs/common';
import type { UserBlockReader } from '@common/conversation-context/user-block-reader.port';
import {
  USER_BLOCKS,
  type UserBlockRepository,
} from '../domain/ports/user-block.repository.port';

/** `UserBlockReader` (feed reads it) on the blocks repository. */
@Injectable()
export class RepositoryUserBlockReader implements UserBlockReader {
  constructor(
    @Inject(USER_BLOCKS)
    private readonly blocks: Pick<
      UserBlockRepository,
      'directions' | 'blockedIdsBy'
    >,
  ) {}

  async between(
    viewerId: string,
    otherId: string,
  ): Promise<{ blockedByMe: boolean; blockedMe: boolean }> {
    return (
      (await this.blocks.directions(viewerId, [otherId])).get(otherId) ?? {
        blockedByMe: false,
        blockedMe: false,
      }
    );
  }

  blockedBy(viewerId: string): Promise<readonly string[]> {
    return this.blocks.blockedIdsBy(viewerId);
  }
}
