import type { ChatMessage as ChatMessageRow } from '@infra/database/generated/prisma/client';
import type { ChatMessageType } from '../domain/chat-message-type.type';
import type { ChatMessage } from '../domain/chat-message.type';

/** A `chat_messages` row as the entity; the check constraint keeps `type` to text and image. */
export function toChatMessage(row: ChatMessageRow): ChatMessage {
  return {
    id: row.id,
    conversationId: row.conversationId,
    senderId: row.senderId,
    clientMessageId: row.clientMessageId,
    type: toMessageType(row.type),
    body: row.body,
    mediaId: row.mediaId,
    readAt: row.readAt,
    createdAt: row.createdAt,
  };
}

function toMessageType(value: string): ChatMessageType {
  if (value === 'text' || value === 'image') return value;
  throw new Error(`Unknown chat message type ${value}`);
}
