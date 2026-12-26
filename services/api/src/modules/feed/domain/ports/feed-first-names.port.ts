export const FEED_FIRST_NAMES = Symbol('FEED_FIRST_NAMES');

/** D-4: the first word of each customer's profile name; a customer without one maps to null or is absent. */
export interface FeedFirstNames {
  firstNamesOf(userIds: readonly string[]): Promise<Map<string, string | null>>;
}
