import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { ChatContextType } from '../chat-context-type.type';
import type { ChatRole } from '../chat-role.type';
import type { Conversation } from '../conversation.type';
import type { NewConversation } from '../new-conversation.type';

/** Injection token of the ConversationRepository port. */
export const CONVERSATIONS = Symbol('CONVERSATIONS');

/** The conversations (table `conversations`). */
export interface ConversationRepository {
  findById(id: string): Promise<Conversation | null>;

  /** The conversation on this context where `userId` is on side `role`; null for none. */
  findOnContext(
    contextType: ChatContextType,
    contextId: string,
    role: ChatRole,
    userId: string,
  ): Promise<Conversation | null>;

  /** Inserts it; null when the pair already has one on this context (a parallel open). */
  create(conversation: NewConversation): Promise<Conversation | null>;

  /** Locks the row for the rest of the transaction (`SELECT … FOR UPDATE`), then reads it. */
  lockForWrite(id: string): Promise<Conversation | null>;

  /** Sets `lastMessageAt` (under the row lock). */
  touch(id: string, lastMessageAt: Date): Promise<void>;

  /**
   * `userId`'s conversations with at least one message, newest `lastMessageAt` first, then
   * id; the page cursor's `createdAt` holds the last item's `lastMessageAt`.
   */
  listFor(userId: string, page: PageRequest): Promise<Page<Conversation>>;

  /**
   * `userId`'s conversations on one context, empty ones included (#998), newest `createdAt`
   * first, then id.
   */
  listOnContext(
    userId: string,
    context: Readonly<{ contextType: ChatContextType; contextId: string }>,
    page: PageRequest,
  ): Promise<Page<Conversation>>;

  /** Every conversation between the two users, either side. */
  between(userId: string, otherId: string): Promise<Conversation[]>;
}
