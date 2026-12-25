import type { ChatMessageType } from './chat-message-type.type';

/** One message of a conversation (chat.md §3.2), never edited or deleted. */
export type ChatMessage = Readonly<{
  id: string;
  conversationId: string;
  senderId: string;
  clientMessageId: string;
  type: ChatMessageType;
  /** The text; an image's caption or null. */
  body: string | null;
  /** The `chat.image` file of an image; null for text. */
  mediaId: string | null;
  /** Null until the recipient reads it. */
  readAt: Date | null;
  createdAt: Date;
}>;
