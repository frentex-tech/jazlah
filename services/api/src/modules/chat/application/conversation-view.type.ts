import type { BlockDirection } from '../domain/block-direction.type';
import type { ChatRole } from '../domain/chat-role.type';
import type { ConversationSummary } from '../domain/conversation-summary.type';
import type { Conversation } from '../domain/conversation.type';
import type { ReadOnlyReason } from '../domain/read-only-reason.type';
import type { ConversationContextCard } from './conversation-context-card.type';

/** A conversation as one participant (`viewerId`) sees it (chat.md §3.1). */
export type ConversationView = Readonly<{
  viewerId: string;
  conversation: Conversation;
  context: ConversationContextCard;
  myRole: ChatRole;
  counterpart: Readonly<{ userId: string; name: string | null }>;
  summary: ConversationSummary;
  block: BlockDirection;
  readOnlyReason: ReadOnlyReason | null;
}>;
