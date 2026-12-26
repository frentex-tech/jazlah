import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { ChatParticipants } from '../domain/ports/chat-participants.port';

/**
 * The account check open and send make before their own rules (chat.md §9, moderation.md
 * K-11): a user moderation banned from the feed answers 403 FEED_BANNED.
 */
export async function assertCanChat(
  participants: Pick<ChatParticipants, 'isFeedBanned'>,
  userId: string,
): Promise<void> {
  if (await participants.isFeedBanned(userId)) {
    throw new AppError(ErrorCode.FEED_BANNED);
  }
}
