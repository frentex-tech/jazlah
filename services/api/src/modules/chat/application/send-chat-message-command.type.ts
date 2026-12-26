import type { ChatMessageType } from '../domain/chat-message-type.type';

/** A participant sends a message (chat.md §5.7); `body` already trimmed, blank as null. */
export type SendChatMessageCommand = Readonly<{
  userId: string;
  conversationId: string;
  clientMessageId: string;
  type: ChatMessageType;
  body: string | null;
  /** The image's file; null for text. */
  mediaId: string | null;
}>;
