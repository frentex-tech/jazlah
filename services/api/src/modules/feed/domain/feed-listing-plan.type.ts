import type { FeedListingStatus } from './feed-listing-status.type';

/** What an owner action does to a listing (feed.md §2.2). */
export type FeedListingPlan = Readonly<{
  /** The status after the action. */
  to: FeedListingStatus;
  /** Already done: answer the same listing, change nothing. */
  noop: boolean;
  /** `expiresAt = now + listingDays`. */
  renews: boolean;
  /** The action makes a listing live again: check `maxActiveListings`. */
  checksLimit: boolean;
}>;
