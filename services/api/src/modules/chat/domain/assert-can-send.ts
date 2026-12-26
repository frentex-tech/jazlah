import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { assertNotBlocked } from './assert-not-blocked';
import type { BlockDirection } from './block-direction.type';
import { readOnlyReasonOf } from './read-only-reason-of';

/**
 * The send checks after the participant and the stored repeat (chat.md §5.7): USER_BLOCKED,
 * then CONVERSATION_READ_ONLY with `details.reason` (`counterpart_deactivated` before
 * `context_unavailable`, as §2.1 orders them).
 */
export function assertCanSend(
  block: BlockDirection,
  counterpartDeactivated: boolean,
  contextAvailable: boolean,
): void {
  assertNotBlocked(block);
  const reason = readOnlyReasonOf(
    block,
    counterpartDeactivated,
    contextAvailable,
    // assertCanChat answered FEED_BANNED before this runs.
    false,
  );
  if (reason !== null) {
    throw new AppError(ErrorCode.CONVERSATION_READ_ONLY, {
      details: { reason },
    });
  }
}
