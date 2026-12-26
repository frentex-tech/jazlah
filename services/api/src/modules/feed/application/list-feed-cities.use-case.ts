import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  FEED_CITY_SOURCES,
  type FeedCitySources,
} from '../domain/ports/feed-city-sources.port';

const CACHE_MS = 60_000;

/**
 * The feed's city picker (feed.md §4.1, D-3): the coverage cities first in their order,
 * then the other cities of live listings and open requests by AR name. Cached 60 s.
 */
@Injectable()
export class ListFeedCitiesUseCase {
  // shortcut: one in-memory copy per API process (each may lag up to 60 s), move to Redis if the list must agree across processes.
  private cached: { at: number; cities: string[] } | null = null;

  constructor(
    @Inject(FEED_CITY_SOURCES) private readonly sources: FeedCitySources,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<string[]> {
    const now = this.clock.now();
    if (this.cached !== null && now.getTime() - this.cached.at < CACHE_MS)
      return this.cached.cities;
    const [coverage, market] = await Promise.all([
      this.sources.coverageCities(),
      this.sources.marketCities(now),
    ]);
    const first = [...new Set(coverage)];
    const known = new Set(first);
    const rest = [...new Set(market)]
      .filter((city) => !known.has(city))
      .sort((a, b) => a.localeCompare(b, 'ar'));
    const cities = [...first, ...rest];
    this.cached = { at: now.getTime(), cities };
    return cities;
  }
}
