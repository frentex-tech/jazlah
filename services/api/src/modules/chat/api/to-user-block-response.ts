import type { UserBlockView } from '../application/user-block-view.type';
import type { UserBlockResponseDto } from './dto/user-block-response.dto';

/** A block as its blocker reads it (chat.md §7). */
export function toUserBlockResponse(view: UserBlockView): UserBlockResponseDto {
  return { ...view, blockedAt: view.blockedAt?.toISOString() ?? null };
}
