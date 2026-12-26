import type { ChatMessage } from './chat-message.type';

/** A conversation's message facts for one participant (chat.md §3.1). */
export type ConversationSummary = Readonly<{
  /** The newest message; null before the first. */
  lastMessage: ChatMessage | null;
  /** The other user's messages this participant has not read. */
  unreadCount: number;
  /** This participant's newest message the other user has read; null for none. */
  counterpartReadUpToMessageId: string | null;
}>;
