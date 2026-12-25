import type { BlockDirection } from './block-direction.type';
import type { ReadOnlyReason } from './read-only-reason.type';

/**
 * Why the caller can't send, or null (chat.md §2.1). When several apply the first of
 * `blocked_by_me`, `blocked_me`, `counterpart_deactivated`, `context_unavailable` wins.
 */
export function readOnlyReasonOf(
  block: BlockDirection,
  counterpartDeactivated: boolean,
  contextAvailable: boolean,
): ReadOnlyReason | null {
  if (block.blockedByMe) return 'blocked_by_me';
  if (block.blockedMe) return 'blocked_me';
  if (counterpartDeactivated) return 'counterpart_deactivated';
  if (!contextAvailable) return 'context_unavailable';
  return null;
}
