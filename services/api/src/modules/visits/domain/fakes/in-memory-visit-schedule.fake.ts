import { DEFAULT_VISIT_SETTINGS } from '../default-visit-settings.constants';
import type { VendorVisitChanges } from '../vendor-visit-changes.type';
import type { VendorVisitConfig } from '../vendor-visit-config.type';
import type { VisitSchedule } from '../ports/visit-schedule.port';
import type { VisitScheduleWriter } from '../ports/visit-schedule-writer.port';
import type { VisitOverrideScope } from '../visit-override-scope.type';
import type { VisitOverride } from '../visit-override.type';
import type { VisitSettings } from '../visit-settings.type';

/** VisitSchedule and its writer in memory, for unit tests. */
export class InMemoryVisitSchedule
  implements VisitSchedule, VisitScheduleWriter
{
  readonly settingsId = 'visit-settings-1';
  current: VisitSettings = DEFAULT_VISIT_SETTINGS;
  readonly vendors = new Map<string, VendorVisitConfig>();
  overrideRows: (VisitOverride & { vendorId: string })[] = [];

  addVendor(config: Partial<VendorVisitConfig> & { vendorId: string }): void {
    this.vendors.set(config.vendorId, {
      visitsEnabled: true,
      visitFeeHalalas: 0,
      feeCreditAvailable: false,
      farm: {
        latitude: 24.7136,
        longitude: 46.6753,
        address: null,
        instructions: null,
      },
      active: true,
      ...config,
    });
  }

  settings(): Promise<VisitSettings> {
    return Promise.resolve(this.current);
  }

  vendor(vendorId: string): Promise<VendorVisitConfig | null> {
    return Promise.resolve(this.vendors.get(vendorId) ?? null);
  }

  overrides(
    vendorId: string,
    from: string,
    to: string,
  ): Promise<readonly VisitOverride[]> {
    return Promise.resolve(
      this.overrideRows.filter(
        (row) =>
          row.vendorId === vendorId &&
          (row.date === null || (row.date >= from && row.date <= to)),
      ),
    );
  }

  replaceSettings(settings: VisitSettings): Promise<string> {
    this.current = settings;
    return Promise.resolve(this.settingsId);
  }

  updateVendor(
    vendorId: string,
    changes: VendorVisitChanges,
  ): Promise<boolean> {
    const config = this.vendors.get(vendorId);
    if (config === undefined) return Promise.resolve(false);
    const { farm, ...rest } = changes;
    this.vendors.set(vendorId, {
      ...config,
      ...rest,
      ...(farm === undefined
        ? {}
        : {
            farm:
              farm === null
                ? null
                : {
                    latitude: farm.latitude,
                    longitude: farm.longitude,
                    address: farm.address,
                    instructions:
                      farm.instructions === undefined
                        ? (config.farm?.instructions ?? null)
                        : farm.instructions,
                  },
          }),
    });
    return Promise.resolve(true);
  }

  putOverride(vendorId: string, override: VisitOverride): Promise<void> {
    this.overrideRows = [
      ...this.overrideRows.filter((row) => !sameScope(row, vendorId, override)),
      { ...override, vendorId },
    ];
    return Promise.resolve();
  }

  deleteOverride(vendorId: string, scope: VisitOverrideScope): Promise<void> {
    this.overrideRows = this.overrideRows.filter(
      (row) => !sameScope(row, vendorId, scope),
    );
    return Promise.resolve();
  }
}

function sameScope(
  row: VisitOverride & { vendorId: string },
  vendorId: string,
  scope: VisitOverrideScope,
): boolean {
  return (
    row.vendorId === vendorId &&
    row.weekday === scope.weekday &&
    row.date === scope.date
  );
}
