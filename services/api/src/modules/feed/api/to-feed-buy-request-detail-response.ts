import type { FeedBuyRequestDetailView } from '../application/feed-buy-request-detail-view.type';
import type { FeedBuyRequestDetailResponseDto } from './dto/feed-buy-request-detail-response.dto';
import { toFeedBuyRequestResponse } from './to-feed-buy-request-response';

/** The signed-in viewer's shape (feed.md §3.6). */
export function toFeedBuyRequestDetailResponse(
  view: FeedBuyRequestDetailView,
): FeedBuyRequestDetailResponseDto {
  return {
    ...toFeedBuyRequestResponse(view),
    isMine: view.isMine,
    canRespond: view.canRespond,
    blockedByMe: view.blockedByMe,
    blockedMe: view.blockedMe,
  };
}
