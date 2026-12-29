import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { VisitScheduleWriter } from '../domain/ports/visit-schedule-writer.port';
import type { VendorVisitChanges } from '../domain/vendor-visit-changes.type';
import type { VisitOverrideScope } from '../domain/visit-override-scope.type';
import type { VisitOverride } from '../domain/visit-override.type';
import type { VisitSettings } from '../domain/visit-settings.type';
import { VisitScheduleMapper } from './visit-schedule.mapper';

/** `VisitScheduleWriter` on `visit_settings`, the vendor's visit columns and `vendor_visit_overrides`. */
@Injectable()
export class PrismaVisitScheduleWriter implements VisitScheduleWriter {
  constructor(private readonly db: DbContext) {}

  async replaceSettings(settings: VisitSettings): Promise<string> {
    const data = {
      defaultSlots: VisitScheduleMapper.toWeekJson(settings.defaultSlots),
      maxVisitorsPerBooking: settings.maxVisitorsPerBooking,
      bookingHorizonDays: settings.bookingHorizonDays,
      minLeadMinutes: settings.minLeadMinutes,
      depositPayHours: settings.depositPayHours,
    };
    const row = await this.query(() =>
      this.db.client.visitSettings.upsert({
        where: { singleton: true },
        create: data,
        update: data,
        select: { id: true },
      }),
    );
    return row.id;
  }

  async updateVendor(
    vendorId: string,
    changes: VendorVisitChanges,
  ): Promise<boolean> {
    const { farm } = changes;
    const { count } = await this.query(() =>
      this.db.client.vendor.updateMany({
        where: { id: vendorId },
        data: {
          visitsEnabled: changes.visitsEnabled,
          visitFeeHalalas: changes.visitFeeHalalas,
          feeCreditAvailable: changes.feeCreditAvailable,
          ...(farm === undefined
            ? {}
            : {
                farmLatitude: farm?.latitude ?? null,
                farmLongitude: farm?.longitude ?? null,
                farmAddress: farm?.address ?? null,
                ...(farm !== null && farm.instructions === undefined
                  ? {}
                  : {
                      farmInstructionsAr: farm?.instructions?.ar ?? null,
                      farmInstructionsEn: farm?.instructions?.en ?? null,
                    }),
              }),
        },
      }),
    );
    return count > 0;
  }

  async putOverride(vendorId: string, override: VisitOverride): Promise<void> {
    const data = {
      closed: override.closed,
      slots: VisitScheduleMapper.toSlotsJson(override.slots),
    };
    await this.query(() =>
      override.date === null
        ? this.db.client.vendorVisitOverride.upsert({
            where: {
              vendorId_weekday: { vendorId, weekday: override.weekday },
            },
            create: { vendorId, weekday: override.weekday, ...data },
            update: data,
            select: { id: true },
          })
        : this.db.client.vendorVisitOverride.upsert({
            where: {
              vendorId_date: {
                vendorId,
                date: VisitScheduleMapper.toDateColumn(override.date),
              },
            },
            create: {
              vendorId,
              date: VisitScheduleMapper.toDateColumn(override.date),
              ...data,
            },
            update: data,
            select: { id: true },
          }),
    );
  }

  async deleteOverride(
    vendorId: string,
    scope: VisitOverrideScope,
  ): Promise<void> {
    await this.query(() =>
      this.db.client.vendorVisitOverride.deleteMany({
        where:
          scope.date === null
            ? { vendorId, weekday: scope.weekday }
            : { vendorId, date: VisitScheduleMapper.toDateColumn(scope.date) },
      }),
    );
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
