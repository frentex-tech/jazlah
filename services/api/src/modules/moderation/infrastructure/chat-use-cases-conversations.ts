import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import {
  FindModeratedConversationUseCase,
  ReadConversationTranscriptUseCase,
} from '@modules/chat';
import type { ModeratedConversation } from '../domain/moderated-conversation.type';
import type { ChatConversations } from '../domain/ports/chat-conversations.port';
import type { TranscriptMessage } from '../domain/transcript-message.type';
import type { TranscriptQuery } from '../domain/transcript-query.type';

/** `ChatConversations` on the chat module's two moderation use cases (chat.md §9). */
@Injectable()
export class ChatUseCasesConversations implements ChatConversations {
  constructor(
    private readonly findConversation: FindModeratedConversationUseCase,
    private readonly readTranscript: ReadConversationTranscriptUseCase,
  ) {}

  find(conversationId: string): Promise<ModeratedConversation | null> {
    return this.findConversation.execute(conversationId);
  }

  transcript(query: TranscriptQuery): Promise<Page<TranscriptMessage>> {
    return this.readTranscript.execute(query);
  }
}
