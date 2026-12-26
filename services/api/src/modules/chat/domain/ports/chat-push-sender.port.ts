import type { ChatPush } from '../chat-push.type';

/** Injection token of the ChatPushSender port. */
export const CHAT_PUSH_SENDER = Symbol('CHAT_PUSH_SENDER');

/** The recipient's devices and the push integration (route `chat`, thread `chat:{id}`). */
export interface ChatPushSender {
  /** The user's device push tokens; none is an empty list. */
  tokensOf(userId: string): Promise<readonly string[]>;

  send(push: ChatPush, signal: AbortSignal): Promise<void>;
}
