import type { ChatContextType } from './chat-context-type.type';

/** A 1:1 conversation between a buyer and a seller about one feed context (chat.md §3.1). */
export type Conversation = Readonly<{
  id: string;
  contextType: ChatContextType;
  contextId: string;
  buyerId: string;
  sellerId: string;
  /** Null until the first message; the newest message's `createdAt` after it. */
  lastMessageAt: Date | null;
  createdAt: Date;
}>;
