import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { CharitySettings } from '../domain/charity-settings.type';
import { DEFAULT_CHARITY_SETTINGS } from '../domain/default-charity-settings.constants';
import type { CharitySettingsRepository } from '../domain/ports/charity-settings.repository.port';

/** `CharitySettingsRepository` on the `charity_settings` singleton; the defaults until saved. */
@Injectable()
export class PrismaCharitySettingsRepository implements CharitySettingsRepository {
  constructor(private readonly db: DbContext) {}

  // findFirst, not findUnique: batched findUnique reads fail on the Boolean key (#338).
  async get(): Promise<CharitySettings> {
    const row = await this.query(() =>
      this.db.client.charitySettings.findFirst({
        where: { singleton: true },
      }),
    );
    if (row === null) return DEFAULT_CHARITY_SETTINGS;
    return {
      autoOpenNext: row.autoOpenNext,
      nextAnimal: row.nextAnimal,
      nextTotalShares: row.nextTotalShares,
      nextPriceHalalasPerShare: row.nextPriceHalalasPerShare,
      maxSharesPerContribution: row.maxSharesPerContribution,
    };
  }

  async save(settings: CharitySettings): Promise<string> {
    const row = await this.query(() =>
      this.db.client.charitySettings.upsert({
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
