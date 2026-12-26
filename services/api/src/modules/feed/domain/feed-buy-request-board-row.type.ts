import type { FeedBuyRequest } from './feed-buy-request.type';

/** A board row: the request and its distance in metres from `near` (null without `near` or a location). */
export interface FeedBuyRequestBoardRow {
  request: FeedBuyRequest;
  distanceM: number | null;
}
