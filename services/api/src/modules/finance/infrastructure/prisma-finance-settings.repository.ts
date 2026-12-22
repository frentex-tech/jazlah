import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { DEFAULT_FINANCE_SETTINGS } from '../domain/default-finance-settings.constants';
import type { FinanceSettings } from '../domain/finance-settings.type';
import type { FinanceSettingsRepository } from '../domain/ports/finance-settings.repository.port';

/** `FinanceSettingsRepository` on the one-row `finance_settings`; the defaults while it is absent. */
@Injectable()
export class PrismaFinanceSettingsRepository implements FinanceSettingsRepository {
  constructor(private readonly db: DbContext) {}

  // findFirst, not findUnique: batched findUnique reads fail on the Boolean key (#338).
  async get(): Promise<FinanceSettings> {
    const row = await this.query(() =>
      this.db.client.financeSettings.findFirst({ where: { singleton: true } }),
    );
    return row === null
      ? DEFAULT_FINANCE_SETTINGS
      : {
          defaultCommissionBasisPoints: row.defaultCommissionBasisPoints,
          payoutDay: row.payoutDay,
          minPayoutHalalas: row.minPayoutHalalas,
        };
  }

  async save(settings: FinanceSettings): Promise<string> {
    const row = await this.query(() =>
      this.db.client.financeSettings.upsert({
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
