import type { FEED_BUY_REQUEST_ACTIONS } from './feed-buy-request-actions.constants';

/** An owner action on a buy request (feed.md §2.3). */
export type FeedBuyRequestAction = (typeof FEED_BUY_REQUEST_ACTIONS)[number];
