import type { FeedListingAction } from '../domain/feed-listing-action.type';
import type { FeedListingView } from './feed-listing-view.type';

/** The owner's listing (feed.md §3.4). */
export type MyFeedListingView = FeedListingView &
  Readonly<{
    conversationsCount: number;
    allowedActions: FeedListingAction[];
  }>;
