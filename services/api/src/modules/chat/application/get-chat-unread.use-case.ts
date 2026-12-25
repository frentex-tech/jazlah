import { Inject, Injectable } from '@nestjs/common';
import type { ChatUnread } from '../domain/chat-unread.type';
import {
  CHAT_MESSAGES,
  type ChatMessageRepository,
} from '../domain/ports/chat-message.repository.port';

/** The tab badge: conversations with unread messages, and how many (chat.md §5.4). */
@Injectable()
export class GetChatUnreadUseCase {
  constructor(
    @Inject(CHAT_MESSAGES)
    private readonly messages: Pick<ChatMessageRepository, 'unreadOf'>,
  ) {}

  execute(userId: string): Promise<ChatUnread> {
    return this.messages.unreadOf(userId);
  }
}
