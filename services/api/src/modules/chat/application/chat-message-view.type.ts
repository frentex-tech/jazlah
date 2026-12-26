import type { ChatImageLink } from '../domain/chat-image-link.type';
import type { ChatMessage } from '../domain/chat-message.type';

/** A message with a fresh read link of its image (null for text). */
export type ChatMessageView = Readonly<{
  message: ChatMessage;
  image: ChatImageLink | null;
}>;
