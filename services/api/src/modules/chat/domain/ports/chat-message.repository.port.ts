import type { Page } from '@common/pagination/page.type';
import type { PageCursor } from '@common/pagination/page-cursor.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { ChatMessage } from '../chat-message.type';
import type { ChatUnread } from '../chat-unread.type';
import type { ConversationSummary } from '../conversation-summary.type';
import type { NewChatMessage } from '../new-chat-message.type';

/** Injection token of the ChatMessageRepository port. */
export const CHAT_MESSAGES = Symbol('CHAT_MESSAGES');

/** The messages (table `chat_messages`), ordered by `(createdAt, id)`. */
export interface ChatMessageRepository {
  findById(id: string): Promise<ChatMessage | null>;

  /** The sender's message with this client id in the conversation; null for none. */
  findByClientId(
    conversationId: string,
    senderId: string,
    clientMessageId: string,
  ): Promise<ChatMessage | null>;

  /** Whether a message already shows this file. */
  isMediaUsed(mediaId: string): Promise<boolean>;

  /** Inserts it; VALIDATION_FAILED on `mediaId` when another message took the file meanwhile. */
  insert(message: NewChatMessage): Promise<ChatMessage>;

  /** Back-scroll: newest first, keyset after the cursor. */
  listBack(
    conversationId: string,
    page: PageRequest,
  ): Promise<Page<ChatMessage>>;

  /** Resync: the messages strictly after `after`, oldest first, at most `limit`. */
  listAfter(
    conversationId: string,
    after: PageCursor,
    limit: number,
  ): Promise<ChatMessage[]>;

  /** The transcript: oldest first, strictly after the cursor, only `createdAt <= until` (null: all). */
  listOldestFirst(
    conversationId: string,
    until: Date | null,
    page: PageRequest,
  ): Promise<Page<ChatMessage>>;

  /**
   * Marks read the unread messages of the other participant (sender ≠ `readerId`) at or
   * before `upTo`; how many changed.
   */
  markRead(
    conversationId: string,
    readerId: string,
    upTo: PageCursor,
    at: Date,
  ): Promise<number>;

  /** Each conversation's summary for `viewerId`, by conversation id. */
  summaries(
    conversationIds: readonly string[],
    viewerId: string,
  ): Promise<ReadonlyMap<string, ConversationSummary>>;

  /** `userId`'s unread messages across their conversations. */
  unreadOf(userId: string): Promise<ChatUnread>;
}
