import type { FeedBuyRequestFields } from '../domain/feed-buy-request-fields.type';

/** The owner edits a request: any subset of the POST fields (feed.md §4.5); a field left out stays. */
export interface UpdateMyFeedBuyRequestCommand {
  id: string;
  userId: string;
  changes: Partial<FeedBuyRequestFields>;
}
