import type { ChatMessage } from './chat-message.type';

/** A message to insert; `createdAt` is set under the conversation's row lock. */
export type NewChatMessage = Omit<ChatMessage, 'id' | 'readAt'>;
