import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { BlockDirection } from './block-direction.type';

/** USER_BLOCKED (`details.blockedBy`: `me` first, then `them`) while either side blocked the other (chat.md §7). */
export function assertNotBlocked(block: BlockDirection): void {
  if (block.blockedByMe || block.blockedMe) {
    throw new AppError(ErrorCode.USER_BLOCKED, {
      details: { blockedBy: block.blockedByMe ? 'me' : 'them' },
    });
  }
}
