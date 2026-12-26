export const FEED_SELLERS = Symbol('FEED_SELLERS');

/** Who may sell feed: `users.is_feed_seller` (set when an admin approves an application), and who is banned from it. */
export interface FeedSellers {
  isSeller(userId: string): Promise<boolean>;
  /** The subset of `userIds` that are approved sellers. */
  sellersAmong(userIds: readonly string[]): Promise<Set<string>>;
  /** Whether moderation banned the user from the feed (`users.feed_banned`, moderation.md §8). */
  isBanned(userId: string): Promise<boolean>;
}
