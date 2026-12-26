import type { FeedBuyRequestView } from './feed-buy-request-view.type';

/** The signed-in viewer's detail (feed.md §3.6). */
export interface FeedBuyRequestDetailView extends FeedBuyRequestView {
  isMine: boolean;
  canRespond: boolean;
  blockedByMe: boolean;
  blockedMe: boolean;
}
