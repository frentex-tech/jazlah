import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { ChatSendLimit } from '../ports/chat-send-limit.port';

/** ChatSendLimit counting per sender, with no window: RATE_LIMITED past `limit` (unit tests only). */
export class CountingChatSendLimit implements ChatSendLimit {
  counts = new Map<string, number>();

  constructor(private readonly limit: number) {}

  consume(senderId: string): Promise<void> {
    const count = (this.counts.get(senderId) ?? 0) + 1;
    this.counts.set(senderId, count);
    return count > this.limit
      ? Promise.reject(
          new AppError(ErrorCode.RATE_LIMITED, { retryAfterSeconds: 60 }),
        )
      : Promise.resolve();
  }
}
