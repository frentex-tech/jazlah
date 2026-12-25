import { runAfterCommit } from '@infra/database/run-after-commit';
import { REALTIME_EVENTS } from '@infra/realtime/realtime.constants';
import type { Realtime } from '@infra/realtime/realtime.port';
import type { Conversation } from '../domain/conversation.type';
import { userRoom } from './user-room';

/** `chat.conversation` to both participants of each conversation, after the commit (chat.md §6). */
export function notifyPairConversations(
  realtime: Pick<Realtime, 'emitTo'>,
  conversations: readonly Conversation[],
): void {
  runAfterCommit(() => {
    for (const conversation of conversations) {
      for (const userId of [conversation.buyerId, conversation.sellerId]) {
        realtime.emitTo(userRoom(userId), REALTIME_EVENTS.chatConversation, {
          conversationId: conversation.id,
        });
      }
    }
  });
}
