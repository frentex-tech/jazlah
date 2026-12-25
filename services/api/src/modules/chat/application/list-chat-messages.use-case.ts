import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  CHAT_MESSAGES,
  type ChatMessageRepository,
} from '../domain/ports/chat-message.repository.port';
import {
  CONVERSATIONS,
  type ConversationRepository,
} from '../domain/ports/conversation.repository.port';
import { ChatMessagePresenter } from './chat-message-presenter';
import type { ChatMessagePage } from './chat-message-page.type';
import type { ListChatMessagesQuery } from './list-chat-messages-query.type';
import { loadConversationOf } from './load-conversation-of';

/**
 * A conversation's messages (chat.md §5.5): back-scroll newest first by page, or a resync
 * of the messages strictly after one, oldest first, `nextCursor` null. NOT_FOUND unless
 * the caller is a participant; VALIDATION_FAILED on `after` for a message not in it.
 */
@Injectable()
export class ListChatMessagesUseCase {
  constructor(
    @Inject(CONVERSATIONS)
    private readonly conversations: Pick<ConversationRepository, 'findById'>,
    @Inject(CHAT_MESSAGES)
    private readonly messages: Pick<
      ChatMessageRepository,
      'findById' | 'listBack' | 'listAfter'
    >,
    @Inject(ChatMessagePresenter)
    private readonly presenter: Pick<ChatMessagePresenter, 'present'>,
  ) {}

  async execute(
    userId: string,
    conversationId: string,
    query: ListChatMessagesQuery,
  ): Promise<ChatMessagePage> {
    await loadConversationOf(this.conversations, conversationId, userId);
    if (query.mode === 'back') {
      const page = await this.messages.listBack(conversationId, query.page);
      return {
        items: await this.presenter.present(page.items),
        nextCursor: page.nextCursor,
      };
    }
    const after = await this.messages.findById(query.after);
    if (after === null || after.conversationId !== conversationId) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [{ field: 'after', constraints: ['isMessageOfConversation'] }],
      });
    }
    const rows = await this.messages.listAfter(
      conversationId,
      after,
      query.limit,
    );
    return { items: await this.presenter.present(rows), nextCursor: null };
  }
}
