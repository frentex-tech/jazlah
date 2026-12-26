import { buyRequestAllowedActions } from '../domain/feed-buy-request.state-machine';
import type { FeedBuyRequestView } from './feed-buy-request-view.type';
import type { MyFeedBuyRequestView } from './my-feed-buy-request-view.type';

/** The owner's view of `view`: a banned owner may only close (K-11). */
export function toMyFeedBuyRequestView(
  view: FeedBuyRequestView,
  ownerBanned: boolean,
): MyFeedBuyRequestView {
  return {
    ...view,
    allowedActions: buyRequestAllowedActions(view.status, ownerBanned),
  };
}
