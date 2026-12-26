import type { FeedType } from './feed-type.type';

/** A feed type as the admin sees it (feed.md §3.1 `AdminFeedType`). */
export interface AdminFeedType extends FeedType {
  /** Listings of the type that are `active` and not yet expired (D-7). */
  activeListingsCount: number;
}
