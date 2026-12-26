import type { FeedBuyRequestFields } from './feed-buy-request-fields.type';

/** A buy request to store, `open` (feed.md §2.3). */
export interface NewFeedBuyRequest extends FeedBuyRequestFields {
  requesterId: string;
  createdAt: Date;
  expiresAt: Date;
}
