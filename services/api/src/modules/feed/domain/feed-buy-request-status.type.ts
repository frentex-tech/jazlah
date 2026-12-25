import type { FEED_BUY_REQUEST_STATUSES } from './feed-buy-request-statuses.constants';

/** A buy request's status (feed.md §2.3). */
export type FeedBuyRequestStatus = (typeof FEED_BUY_REQUEST_STATUSES)[number];
