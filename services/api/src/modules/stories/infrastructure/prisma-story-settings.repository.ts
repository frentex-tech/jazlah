import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { DEFAULT_STORY_SETTINGS } from '../domain/default-story-settings.constants';
import type { StorySettingsRepository } from '../domain/ports/story-settings.repository.port';
import type { StorySettings } from '../domain/story-settings.type';

/** The stories rules in `story_settings` (one row, made on the first save). */
@Injectable()
export class PrismaStorySettingsRepository implements StorySettingsRepository {
  constructor(private readonly db: DbContext) {}

  // findFirst, not findUnique: batched findUnique reads fail on the Boolean key (#338).
  async get(): Promise<StorySettings> {
    const row = await this.query(() =>
      this.db.client.storySettings.findFirst({ where: { singleton: true } }),
    );
    return row === null
      ? DEFAULT_STORY_SETTINGS
      : { moderation: row.moderation, visibilityHours: row.visibilityHours };
  }

  async save(settings: StorySettings): Promise<string> {
    const row = await this.query(() =>
      this.db.client.storySettings.upsert({
        where: { singleton: true },
        create: { ...settings },
        update: { ...settings },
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
