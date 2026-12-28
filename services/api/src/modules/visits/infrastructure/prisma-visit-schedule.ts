import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { DEFAULT_VISIT_SETTINGS } from '../domain/default-visit-settings.constants';
import type { VisitSchedule } from '../domain/ports/visit-schedule.port';
import type { VendorVisitConfig } from '../domain/vendor-visit-config.type';
import type { VisitOverride } from '../domain/visit-override.type';
import type { VisitSettings } from '../domain/visit-settings.type';
import { VisitScheduleMapper } from './visit-schedule.mapper';

/**
 * `VisitSchedule` on `visit_settings` (the singleton; the §8 defaults until it exists),
 * the vendor's visit columns (`active` is its status) and `vendor_visit_overrides`.
 */
@Injectable()
export class PrismaVisitSchedule implements VisitSchedule {
  constructor(private readonly db: DbContext) {}

  // findFirst, not findUnique: batched findUnique reads fail on the Boolean key (#338).
  async settings(): Promise<VisitSettings> {
    const row = await this.query(() =>
      this.db.client.visitSettings.findFirst({ where: { singleton: true } }),
    );
    return row === null
      ? DEFAULT_VISIT_SETTINGS
      : VisitScheduleMapper.toSettings(row);
  }

  async vendor(vendorId: string): Promise<VendorVisitConfig | null> {
    const row = await this.query(() =>
      this.db.client.vendor.findUnique({
        where: { id: vendorId },
        select: VisitScheduleMapper.VENDOR_SELECT,
      }),
    );
    return row === null ? null : VisitScheduleMapper.toConfig(row);
  }

  async overrides(
    vendorId: string,
    from: string,
    to: string,
  ): Promise<readonly VisitOverride[]> {
    const rows = await this.query(() =>
      this.db.client.vendorVisitOverride.findMany({
        where: {
          vendorId,
          OR: [
            { weekday: { not: null } },
            {
              date: {
                gte: VisitScheduleMapper.toDateColumn(from),
                lte: VisitScheduleMapper.toDateColumn(to),
              },
            },
          ],
        },
        orderBy: [{ date: 'asc' }, { id: 'asc' }],
      }),
    );
    return rows.map((row) => VisitScheduleMapper.toOverride(row));
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
