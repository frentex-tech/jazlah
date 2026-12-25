import type { Conversation as ConversationRow } from '@infra/database/generated/prisma/client';
import type { ChatContextType } from '../domain/chat-context-type.type';
import type { Conversation } from '../domain/conversation.type';

/** A `conversations` row as the entity; the check constraint keeps `context_type` to the two contexts. */
export function toConversation(row: ConversationRow): Conversation {
  return {
    id: row.id,
    contextType: toContextType(row.contextType),
    contextId: row.contextId,
    buyerId: row.buyerId,
    sellerId: row.sellerId,
    lastMessageAt: row.lastMessageAt,
    createdAt: row.createdAt,
  };
}

function toContextType(value: string): ChatContextType {
  if (value === 'feed_listing' || value === 'feed_buy_request') return value;
  throw new Error(`Unknown conversation context type ${value}`);
}
