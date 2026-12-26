import type { FeedBuyRequestBoardRow } from './feed-buy-request-board-row.type';

/** A board page: at most `limit` rows, whether more follow, and every match of the filters. */
export interface FeedBuyRequestBoardPage {
  rows: FeedBuyRequestBoardRow[];
  hasMore: boolean;
  totalCount: number;
}
