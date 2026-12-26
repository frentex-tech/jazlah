import type { FeedListingDetailView } from '../application/feed-listing-detail-view.type';
import type { FeedListingDetailResponseDto } from './dto/feed-listing-detail-response.dto';
import { toFeedListingResponse } from './to-feed-listing-response';

/** The signed-in viewer's listing view as FeedListingDetailResponseDto (feed.md §3.3). */
export function toFeedListingDetailResponse(
  view: FeedListingDetailView,
): FeedListingDetailResponseDto {
  const response = toFeedListingResponse(view);
  return {
    ...response,
    seller: { ...response.seller, phone: view.sellerPhone },
    isMine: view.isMine,
    canChat: view.canChat,
    blockedByMe: view.blockedByMe,
    blockedMe: view.blockedMe,
  };
}
