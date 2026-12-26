import { Injectable } from '@nestjs/common';
import { RateLimiter } from '@infra/rate-limit/rate-limiter';
import type { ChatSendLimit } from '../domain/ports/chat-send-limit.port';
import { CHAT_SEND_RATE_LIMIT } from './chat-send-rate-limit.constants';

/** `ChatSendLimit` counted with RateLimiter per sender id (our own id, no personal data). */
@Injectable()
export class RateLimitedChatSends implements ChatSendLimit {
  constructor(private readonly rateLimiter: RateLimiter) {}

  consume(senderId: string): Promise<void> {
    return this.rateLimiter.consume(CHAT_SEND_RATE_LIMIT, senderId);
  }
}
