import type { MyFeedBuyRequestView } from '../application/my-feed-buy-request-view.type';
import type { MyFeedBuyRequestResponseDto } from './dto/my-feed-buy-request-response.dto';
import { toFeedBuyRequestResponse } from './to-feed-buy-request-response';

/** The owner's shape (feed.md §3.7): exact location, no distance, the actions, the removal while removed. */
export function toMyFeedBuyRequestResponse(
  view: MyFeedBuyRequestView,
): MyFeedBuyRequestResponseDto {
  const removed = view.status === 'removed';
  return {
    ...toFeedBuyRequestResponse(view, true),
    allowedActions: view.allowedActions,
    removedReasonCode: removed ? view.request.removedReasonCode : null,
    removedNote: removed ? view.request.removedNote : null,
  };
}
