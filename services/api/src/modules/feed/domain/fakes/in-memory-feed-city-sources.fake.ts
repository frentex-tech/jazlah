import type { FeedCitySources } from '../ports/feed-city-sources.port';

/** FeedCitySources in memory (unit tests only); `reads` counts each read of both sources. */
export class InMemoryFeedCitySources implements FeedCitySources {
  reads = 0;

  constructor(
    public coverage: string[] = [],
    public market: string[] = [],
  ) {}

  coverageCities(): Promise<string[]> {
    this.reads += 1;
    return Promise.resolve([...this.coverage]);
  }

  marketCities(): Promise<string[]> {
    return Promise.resolve([...this.market]);
  }
}
