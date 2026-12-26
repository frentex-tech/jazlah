import type { FeedBanState } from '../domain/feed-ban-state.type';
import type { FeedBanResponseDto } from './dto/feed-ban-response.dto';

/** A customer's feed ban state (contract §5.5), what GET, ban and unban answer. */
export function toFeedBanResponse(state: FeedBanState): FeedBanResponseDto {
  return {
    id: state.id,
    name: state.name,
    phone: state.phone,
    isFeedSeller: state.isFeedSeller,
    feedBanned: state.feedBanned,
    feedBannedAt: state.feedBannedAt?.toISOString() ?? null,
    feedBanReason: state.feedBanReason,
    bannedBy: state.bannedBy === null ? null : { ...state.bannedBy },
    reportId: state.reportId,
  };
}
