import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { DEFAULT_LOYALTY_SETTINGS } from '../domain/default-loyalty-settings.constants';
import type { LoyaltySettings } from '../domain/loyalty-settings.type';
import type { LoyaltySettingsRepository } from '../domain/ports/loyalty-settings.repository.port';

/** `LoyaltySettingsRepository` on the one-row `loyalty_settings`; the defaults while it is absent. */
@Injectable()
export class PrismaLoyaltySettingsRepository implements LoyaltySettingsRepository {
  constructor(private readonly db: DbContext) {}

  // findFirst, not findUnique: batched findUnique reads fail on the Boolean key (#338).
  async get(): Promise<LoyaltySettings> {
    const row = await this.query(() =>
      this.db.client.loyaltySettings.findFirst({ where: { singleton: true } }),
    );
    return row === null ? DEFAULT_LOYALTY_SETTINGS : toSettings(row);
  }

  async save(settings: LoyaltySettings): Promise<string> {
    const row = await this.query(() =>
      this.db.client.loyaltySettings.upsert({
        where: { singleton: true },
        create: { ...settings },
        update: { ...settings },
        select: { id: true },
      }),
    );
    return row.id;
  }

  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

function toSettings(row: LoyaltySettings): LoyaltySettings {
  return {
    pointsPerRiyal: row.pointsPerRiyal,
    halalasPerPoint: row.halalasPerPoint,
    minimumRedeemPoints: row.minimumRedeemPoints,
    maxRedeemPercent: row.maxRedeemPercent,
    expiryDays: row.expiryDays,
    storyPublishedPoints: row.storyPublishedPoints,
    ratingPoints: row.ratingPoints,
    referralPoints: row.referralPoints,
    charityContributionPoints: row.charityContributionPoints,
    goldTierPoints: row.goldTierPoints,
    platinumTierPoints: row.platinumTierPoints,
  };
}
