import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { runAfterCommit } from '@infra/database/run-after-commit';
import { REALTIME_EVENTS } from '@infra/realtime/realtime.constants';
import type { Realtime } from '@infra/realtime/realtime.port';
import { REALTIME } from '@infra/realtime/realtime.token';
import {
  CHAT_MESSAGES,
  type ChatMessageRepository,
} from '../domain/ports/chat-message.repository.port';
import {
  CONVERSATIONS,
  type ConversationRepository,
} from '../domain/ports/conversation.repository.port';
import { ConversationPresenter } from './conversation-presenter';
import type { ConversationView } from './conversation-view.type';
import { loadConversationOf } from './load-conversation-of';
import { userRoom } from './user-room';

/**
 * The caller read the other user's messages up to and including one (chat.md §5.8):
 * idempotent, allowed read-only or blocked. NOT_FOUND unless a participant;
 * VALIDATION_FAILED on `upToMessageId` for a message not in the conversation. When
 * something changed, `chat.read` goes to both participants. Answers the conversation.
 */
@Injectable()
export class ReadConversationUseCase {
  constructor(
    @Inject(CONVERSATIONS)
    private readonly conversations: Pick<ConversationRepository, 'findById'>,
    @Inject(CHAT_MESSAGES)
    private readonly messages: Pick<
      ChatMessageRepository,
      'findById' | 'markRead'
    >,
    @Inject(ConversationPresenter)
    private readonly presenter: Pick<ConversationPresenter, 'present'>,
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    userId: string,
    conversationId: string,
    upToMessageId: string,
  ): Promise<ConversationView> {
    const conversation = await loadConversationOf(
      this.conversations,
      conversationId,
      userId,
    );
    const upTo = await this.messages.findById(upToMessageId);
    if (upTo === null || upTo.conversationId !== conversationId) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [
          { field: 'upToMessageId', constraints: ['isMessageOfConversation'] },
        ],
      });
    }
    const readAt = this.clock.now();
    const changed = await this.messages.markRead(
      conversationId,
      userId,
      upTo,
      readAt,
    );
    if (changed > 0) {
      runAfterCommit(() => {
        for (const id of [conversation.buyerId, conversation.sellerId]) {
          this.realtime.emitTo(userRoom(id), REALTIME_EVENTS.chatRead, {
            conversationId,
            readerId: userId,
            upToMessageId,
            readAt: readAt.toISOString(),
          });
        }
      });
    }
    const [view] = await this.presenter.present(userId, [conversation]);
    return view;
  }
}
