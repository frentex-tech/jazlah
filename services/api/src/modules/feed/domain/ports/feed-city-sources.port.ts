export const FEED_CITY_SOURCES = Symbol('FEED_CITY_SOURCES');

/** Where the feed's city picker reads its cities (feed.md §4.1, D-3). */
export interface FeedCitySources {
  /** The coverage cities, in the coverage module's order. */
  coverageCities(): Promise<string[]>;
  /** The distinct cities of `active` listings and `open` requests not expired at `now`, any order. */
  marketCities(now: Date): Promise<string[]>;
}
