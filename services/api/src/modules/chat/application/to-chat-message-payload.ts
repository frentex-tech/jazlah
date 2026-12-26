import type { ChatMessagePayload } from './chat-message-payload.type';
import type { ChatMessageView } from './chat-message-view.type';

/** A message as `viewerId` reads it (chat.md §3.2). */
export function toChatMessagePayload(
  view: ChatMessageView,
  viewerId: string,
): ChatMessagePayload {
  const { message, image } = view;
  return {
    id: message.id,
    conversationId: message.conversationId,
    clientMessageId: message.clientMessageId,
    senderId: message.senderId,
    sentByMe: message.senderId === viewerId,
    type: message.type,
    body: message.body,
    image:
      image === null
        ? null
        : {
            url: image.url,
            expiresAt: image.expiresAt?.toISOString() ?? null,
            contentType: image.contentType,
          },
    readAt: message.readAt?.toISOString() ?? null,
    createdAt: message.createdAt.toISOString(),
  };
}
