import type { Page } from '@common/pagination/page.type';
import type { ModeratedConversation } from '../moderated-conversation.type';
import type { TranscriptMessage } from '../transcript-message.type';
import type { TranscriptQuery } from '../transcript-query.type';

export const CHAT_CONVERSATIONS = Symbol('MODERATION_CHAT_CONVERSATIONS');

/** Conversations as a report and its transcript need them, implemented on the chat module's exports (chat.md §9). */
export interface ChatConversations {
  /** The conversation with its participants and context; null for none. No visibility check. */
  find(conversationId: string): Promise<ModeratedConversation | null>;

  /**
   * One transcript page, oldest first, only messages with `createdAt <= query.until`:
   * chat's `ReadConversationTranscriptUseCase.execute({ conversationId, until, cursor, limit })`.
   */
  transcript(query: TranscriptQuery): Promise<Page<TranscriptMessage>>;
}
