import type { MyFeedListingView } from '../application/my-feed-listing-view.type';
import type { MyFeedListingResponseDto } from './dto/my-feed-listing-response.dto';
import { toFeedListingResponse } from './to-feed-listing-response';

/** The owner's listing view as MyFeedListingResponseDto (feed.md §3.4): exact location, no distance. */
export function toMyFeedListingResponse(
  view: MyFeedListingView,
): MyFeedListingResponseDto {
  return {
    ...toFeedListingResponse(view, true),
    viewsCount: view.listing.viewsCount,
    conversationsCount: view.conversationsCount,
    allowedActions: view.allowedActions,
    removedReasonCode: view.listing.removedReasonCode,
    removedNote: view.listing.removedNote,
  };
}
