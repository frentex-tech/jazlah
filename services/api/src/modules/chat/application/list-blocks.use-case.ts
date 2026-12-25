import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import {
  CHAT_PARTICIPANTS,
  type ChatParticipants,
} from '../domain/ports/chat-participants.port';
import {
  USER_BLOCKS,
  type UserBlockRepository,
} from '../domain/ports/user-block.repository.port';
import type { UserBlockView } from './user-block-view.type';

/** The users the caller blocked, newest first (chat.md §7.3). */
@Injectable()
export class ListBlocksUseCase {
  constructor(
    @Inject(USER_BLOCKS)
    private readonly blocks: Pick<UserBlockRepository, 'listBy'>,
    @Inject(CHAT_PARTICIPANTS) private readonly participants: ChatParticipants,
  ) {}

  async execute(
    userId: string,
    page: PageRequest,
  ): Promise<Page<UserBlockView>> {
    const found = await this.blocks.listBy(userId, page);
    const people = await this.participants.describe(
      found.items.map((block) => block.blockedId),
    );
    return {
      items: found.items.map((block) => ({
        userId: block.blockedId,
        name: people.get(block.blockedId)?.name ?? null,
        blocked: true,
        blockedAt: block.createdAt,
      })),
      nextCursor: found.nextCursor,
    };
  }
}
