import type { ConversationView } from '../application/conversation-view.type';
import type { ConversationResponseDto } from './dto/conversation-response.dto';

/** A conversation as its viewer reads it (chat.md §3.1). */
export function toConversationResponse(
  view: ConversationView,
): ConversationResponseDto {
  const { conversation, summary, block } = view;
  const last = summary.lastMessage;
  return {
    id: conversation.id,
    context: view.context,
    myRole: view.myRole,
    counterpart: view.counterpart,
    lastMessage:
      last === null
        ? null
        : {
            id: last.id,
            type: last.type,
            body: last.body,
            sentByMe: last.senderId === view.viewerId,
            createdAt: last.createdAt.toISOString(),
          },
    unreadCount: summary.unreadCount,
    counterpartReadUpToMessageId: summary.counterpartReadUpToMessageId,
    blockedByMe: block.blockedByMe,
    blockedMe: block.blockedMe,
    canSend: view.readOnlyReason === null,
    readOnlyReason: view.readOnlyReason,
    lastMessageAt: (
      conversation.lastMessageAt ?? conversation.createdAt
    ).toISOString(),
    createdAt: conversation.createdAt.toISOString(),
  };
}
