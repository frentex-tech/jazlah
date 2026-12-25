/** Injection token of the ChatSendLimit port. */
export const CHAT_SEND_LIMIT = Symbol('CHAT_SEND_LIMIT');

/** The per-sender send limit (chat.md §5.7: 30 messages per 60 s, across conversations). */
export interface ChatSendLimit {
  /** Counts one message; RATE_LIMITED (with Retry-After) over the limit. */
  consume(senderId: string): Promise<void>;
}
