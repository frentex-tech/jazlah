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
import type { ChatMessageView } from './chat-message-view.type';
import { loadConversationOf } from './load-conversation-of';

/** One message with a freshly signed image URL (chat.md §5.6); NOT_FOUND outside the caller's conversation. */
@Injectable()
export class GetChatMessageUseCase {
  constructor(
    @Inject(CONVERSATIONS)
    private readonly conversations: Pick<ConversationRepository, 'findById'>,
    @Inject(CHAT_MESSAGES)
    private readonly messages: Pick<ChatMessageRepository, 'findById'>,
    @Inject(ChatMessagePresenter)
    private readonly presenter: Pick<ChatMessagePresenter, 'present'>,
  ) {}

  async execute(
    userId: string,
    conversationId: string,
    messageId: string,
  ): Promise<ChatMessageView> {
    await loadConversationOf(this.conversations, conversationId, userId);
    const message = await this.messages.findById(messageId);
    if (message === null || message.conversationId !== conversationId) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    const [view] = await this.presenter.present([message]);
    return view;
  }
}
