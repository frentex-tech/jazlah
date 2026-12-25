import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { CoverageService } from '@modules/coverage';
import type { FeedCitySources } from '../domain/ports/feed-city-sources.port';

/** `FeedCitySources`: the coverage module's cities, and the cities on `feed_listings` and `feed_buy_requests`. */
@Injectable()
export class PrismaFeedCitySources implements FeedCitySources {
  constructor(
    private readonly db: DbContext,
    private readonly coverage: CoverageService,
  ) {}

  coverageCities(): Promise<string[]> {
    return this.coverage.cities();
  }

  async marketCities(now: Date): Promise<string[]> {
    try {
      const rows = await this.db.client.$queryRaw<{ city: string }[]>`
        SELECT "city" FROM "feed_listings"
        WHERE "status" = 'active' AND "expires_at" > ${now}
        UNION
        SELECT "city" FROM "feed_buy_requests"
        WHERE "status" = 'open' AND "expires_at" > ${now}`;
      return rows.map((row) => row.city);
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
