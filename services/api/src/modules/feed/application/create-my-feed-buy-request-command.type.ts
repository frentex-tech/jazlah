import type { FeedBuyRequestFields } from '../domain/feed-buy-request-fields.type';

/** A customer posts a buy request (feed.md §4.5). */
export interface CreateMyFeedBuyRequestCommand extends FeedBuyRequestFields {
  userId: string;
  idempotencyKey: string;
}
