import type { Page } from '@common/pagination/page.type';
import type { ModeratedConversation } from '../moderated-conversation.type';
import type { ChatConversations } from '../ports/chat-conversations.port';
import type { TranscriptMessage } from '../transcript-message.type';
import type { TranscriptQuery } from '../transcript-query.type';

/** ChatConversations over fixed conversations and messages (unit tests only); `transcript` ignores the cursor. */
export class FixedChatConversations implements ChatConversations {
  conversations: ModeratedConversation[] = [];
  messages: (TranscriptMessage & { conversationId: string })[] = [];
  readonly queries: TranscriptQuery[] = [];

  find(conversationId: string): Promise<ModeratedConversation | null> {
    return Promise.resolve(
      this.conversations.find((c) => c.id === conversationId) ?? null,
    );
  }

  transcript(query: TranscriptQuery): Promise<Page<TranscriptMessage>> {
    this.queries.push(query);
    const items = this.messages
      .filter(
        (m) =>
          m.conversationId === query.conversationId &&
          m.createdAt <= query.until,
      )
      .slice(0, query.page.limit);
    return Promise.resolve({ items, nextCursor: null });
  }
}
