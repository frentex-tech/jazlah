import type { FeedBuyRequestAction } from '../domain/feed-buy-request-action.type';
import type { FeedBuyRequestView } from './feed-buy-request-view.type';

/** The owner's request (feed.md §3.7): the view and what the owner may do with it now. */
export type MyFeedBuyRequestView = FeedBuyRequestView &
  Readonly<{ allowedActions: FeedBuyRequestAction[] }>;
