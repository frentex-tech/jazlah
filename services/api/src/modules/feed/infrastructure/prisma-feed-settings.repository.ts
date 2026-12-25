import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { DEFAULT_FEED_SETTINGS } from '../domain/default-feed-settings.constants';
import type { FeedSettings } from '../domain/feed-settings.type';
import type { FeedSettingsRepository } from '../domain/ports/feed-settings.repository.port';

/** `FeedSettingsRepository` on the `feed_settings` singleton; the defaults until it exists. */
@Injectable()
export class PrismaFeedSettingsRepository implements FeedSettingsRepository {
  constructor(private readonly db: DbContext) {}

  // findFirst, not findUnique: batched findUnique reads fail on the Boolean key (#338).
  async get(): Promise<FeedSettings> {
    const row = await this.query(() =>
      this.db.client.feedSettings.findFirst({ where: { singleton: true } }),
    );
    return row === null
      ? DEFAULT_FEED_SETTINGS
      : {
          listingDays: row.listingDays,
          expiringSoonHours: row.expiringSoonHours,
          buyRequestDays: row.buyRequestDays,
          maxActiveListings: row.maxActiveListings,
        };
  }

  async replace(settings: FeedSettings): Promise<string> {
    const data = {
      listingDays: settings.listingDays,
      expiringSoonHours: settings.expiringSoonHours,
      buyRequestDays: settings.buyRequestDays,
      maxActiveListings: settings.maxActiveListings,
    };
    const row = await this.query(() =>
      this.db.client.feedSettings.upsert({
        where: { singleton: true },
        create: data,
        update: data,
        select: { id: true },
      }),
    );
    return row.id;
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
