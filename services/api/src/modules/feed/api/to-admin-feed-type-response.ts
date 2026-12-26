import type { AdminFeedType } from '../domain/admin-feed-type.type';
import type { AdminFeedTypeResponseDto } from './dto/admin-feed-type-response.dto';
import { toFeedTypeResponse } from './to-feed-type-response';

/** A feed type as the admin endpoints answer it. */
export function toAdminFeedTypeResponse(
  type: AdminFeedType,
): AdminFeedTypeResponseDto {
  return {
    ...toFeedTypeResponse(type),
    isHidden: type.isHidden,
    activeListingsCount: type.activeListingsCount,
    createdAt: type.createdAt.toISOString(),
    updatedAt: type.updatedAt.toISOString(),
  };
}
