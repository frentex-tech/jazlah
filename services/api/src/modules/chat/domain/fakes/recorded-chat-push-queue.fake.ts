import type { ChatPushQueue } from '../ports/chat-push-queue.port';

/** ChatPushQueue that records the message ids (unit tests only). */
export class RecordedChatPushQueue implements ChatPushQueue {
  messageIds: string[] = [];

  enqueue(messageId: string): Promise<void> {
    this.messageIds.push(messageId);
    return Promise.resolve();
  }
}
