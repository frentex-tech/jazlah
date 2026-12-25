import type { RateLimitOptions } from '@common/decorators/rate-limit-options.type';
import { CHAT_SETTINGS } from '../domain/chat-settings.constants';

/**
 * The per-sender send limit (chat.md §5.7): 30 messages per 60 s across conversations.
 * Fails open while Redis is down: a message costs nothing, and refusing every send during
 * an outage would stop chat.
 */
export const CHAT_SEND_RATE_LIMIT = {
  name: 'chat-send',
  failClosed: false,
  limit: CHAT_SETTINGS.messagesPerMinute,
  windowMs: 60_000,
} as const satisfies RateLimitOptions;
