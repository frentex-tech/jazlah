export const FEED_USER_PHONES = Symbol('FEED_USER_PHONES');

/** A user's account phone, behind «اتصال» (feed.md §3.3). */
export interface FeedUserPhones {
  /** E.164; null when the account was deleted. */
  phoneOf(userId: string): Promise<string | null>;
}
