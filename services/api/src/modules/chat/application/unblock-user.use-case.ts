import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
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
 * The caller removes their own block (chat.md §7.2): idempotent; the other user's block
 * of the caller, if any, stays. CONVERSATION_SELF for oneself, NOT_FOUND for an unknown
 * user and for one who isn't a customer, unless the caller holds a block on them (an
 * older row is still removable). A removed block sends `chat.conversation` to both for each conversation of the pair.
 */
@Injectable()
export class UnblockUserUseCase {
  constructor(
    @Inject(USER_BLOCKS)
    private readonly blocks: Pick<UserBlockRepository, 'remove'>,
    @Inject(CHAT_PARTICIPANTS) private readonly participants: ChatParticipants,
    @Inject(CONVERSATIONS)
    private readonly conversations: Pick<ConversationRepository, 'between'>,
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
  ) {}

  async execute(userId: string, otherId: string): Promise<UserBlockView> {
    if (otherId === userId) throw new AppError(ErrorCode.CONVERSATION_SELF);
    const other = (await this.participants.describe([otherId])).get(otherId);
    if (other === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    if (await this.blocks.remove(userId, otherId)) {
      notifyPairConversations(
        this.realtime,
        await this.conversations.between(userId, otherId),
      );
    } else if (!(await this.participants.isCustomer(otherId))) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return {
      userId: otherId,
      name: other.name,
      blocked: false,
      blockedAt: null,
    };
  }
}
