import type { FeedBuyRequestView } from './feed-buy-request-view.type';

/** A page of the public board (feed.md §4.1). */
export interface FeedBuyRequestBoardView {
  items: FeedBuyRequestView[];
  nextCursor: string | null;
  totalCount: number;
}
