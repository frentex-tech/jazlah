/** Injection token of the ChatPushQueue port. */
export const CHAT_PUSH_QUEUE = Symbol('CHAT_PUSH_QUEUE');

/** Hands a new message's push to the chat push job, once per message. */
export interface ChatPushQueue {
  enqueue(messageId: string): Promise<void>;
}
