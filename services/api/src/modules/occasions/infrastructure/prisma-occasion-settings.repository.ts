import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { DEFAULT_OCCASION_SETTINGS } from '../domain/default-occasion-settings.constants';
import type { OccasionSettings } from '../domain/occasion-settings.type';
import type { OccasionSettingsRepository } from '../domain/ports/occasion-settings.repository.port';
import { OccasionMapper } from './occasion.mapper';

/** `OccasionSettingsRepository` on the `occasion_settings` singleton; the defaults until it exists. */
@Injectable()
export class PrismaOccasionSettingsRepository implements OccasionSettingsRepository {
  constructor(private readonly db: DbContext) {}

  // findFirst, not findUnique: batched findUnique reads fail on the Boolean key (#338).
  async get(): Promise<OccasionSettings> {
    const row = await this.query(() =>
      this.db.client.occasionSettings.findFirst({ where: { singleton: true } }),
    );
    return row === null
      ? DEFAULT_OCCASION_SETTINGS
      : OccasionMapper.toSettings(row);
  }

  async replace(settings: OccasionSettings): Promise<string> {
    const data = {
      depositPct: settings.depositPct,
      reviewThresholdCarcasses: settings.reviewThresholdCarcasses,
      reviewThresholdHalalas: BigInt(settings.reviewThresholdHalalas),
      balanceDueDaysBefore: settings.balanceDueDaysBefore,
      quoteValidityHours: settings.quoteValidityHours,
      carcassesPerDay: settings.carcassesPerDay,
      arrivalWindows: settings.arrivalWindows.map(({ start, end }) => ({
        start,
        end,
      })),
      productIds: [...settings.productIds],
    };
    const row = await this.query(() =>
      this.db.client.occasionSettings.upsert({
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
