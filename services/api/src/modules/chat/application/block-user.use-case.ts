import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { Realtime } from '@infra/realtime/realtime.port';
import { REALTIME } from '@infra/realtime/realtime.token';
import {
  CHAT_PARTICIPANTS,
  type ChatParticipants,
} from '../domain/ports/chat-participants.port';
import {
  CONVERSATIONS,
  type ConversationRepository,
} from '../domain/ports/conversation.repository.port';
import {
  USER_BLOCKS,
  type UserBlockRepository,
} from '../domain/ports/user-block.repository.port';
import { notifyPairConversations } from './notify-pair-conversations';
import type { UserBlockView } from './user-block-view.type';

/**
 * The caller blocks a user (chat.md §7.1): idempotent, a repeat answers the first
 * `blockedAt`. CONVERSATION_SELF for oneself; NOT_FOUND for an unknown user and, alike, for
 * one who isn't a customer (staff), so the answer tells nothing about other ids. A new block
 * sends `chat.conversation` to both for each conversation of the pair.
 */
@Injectable()
export class BlockUserUseCase {
  constructor(
    @Inject(USER_BLOCKS)
    private readonly blocks: Pick<UserBlockRepository, 'find' | 'create'>,
    @Inject(CHAT_PARTICIPANTS) private readonly participants: ChatParticipants,
    @Inject(CONVERSATIONS)
    private readonly conversations: Pick<ConversationRepository, 'between'>,
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(userId: string, otherId: string): Promise<UserBlockView> {
    if (otherId === userId) throw new AppError(ErrorCode.CONVERSATION_SELF);
    const other = (await this.participants.describe([otherId])).get(otherId);
    if (other === undefined || !(await this.participants.isCustomer(otherId))) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    const before = await this.blocks.find(userId, otherId);
    const block =
      before ?? (await this.blocks.create(userId, otherId, this.clock.now()));
    if (before === null) {
      notifyPairConversations(
        this.realtime,
        await this.conversations.between(userId, otherId),
      );
    }
    return {
      userId: otherId,
      name: other.name,
      blocked: true,
      blockedAt: block.createdAt,
    };
  }
}
