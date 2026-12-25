export const FEED_SELLERS = Symbol('FEED_SELLERS');

/** Who may sell feed: `users.is_feed_seller` (set when an admin approves an application). */
export interface FeedSellers {
  isSeller(userId: string): Promise<boolean>;
  /** The subset of `userIds` that are approved sellers. */
  sellersAmong(userIds: readonly string[]): Promise<Set<string>>;
}
