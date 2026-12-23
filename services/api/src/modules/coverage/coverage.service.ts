import { Injectable } from '@nestjs/common';
import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { GeoPoint } from '@infra/database/geo-point.type';
import { isPointInPolygon } from '@infra/database/is-point-in-polygon';
import type { ActiveCoverageZone } from './active-coverage-zone.type';
import { ActiveCoverageZonesCache } from './active-coverage-zones.cache';
import { CoverageZonesService } from './coverage-zones.service';
import type { CoveringZone } from './covering-zone.type';

/**
 * Whether we deliver to a point (FR-LOC-03): the active coverage zone it lies in.
 * Exported for addresses (`isCovered` on each), checkout and kitchen assignment.
 *
 * Checked in memory against the cached active zones list (ActiveCoverageZonesCache),
 * loaded from the database on a miss; while the cache is unavailable, the database
 * answers with the whole active list instead. Inactive zones never count. When
 * zones overlap, the oldest one is the answer.
 */
@Injectable()
export class CoverageService {
  constructor(
    private readonly zones: CoverageZonesService,
    private readonly cache: ActiveCoverageZonesCache,
  ) {}

  /** Every active zone: the cached list when Redis answers, the database when it cannot. */
  private async activeZones(): Promise<readonly ActiveCoverageZone[]> {
    const cached = await this.cache.read();
    if (cached === null) {
      return this.zones.listActive();
    }
    let zones = cached.zones;
    if (zones === null) {
      zones = await this.zones.listActive();
      await this.cache.write(cached.version, zones);
    }
    return zones;
  }

  /** The active zone `point` lies in, or null when no zone covers it. */
  async findZone(point: GeoPoint): Promise<CoveringZone | null> {
    const zone = (await this.activeZones()).find((each) =>
      isPointInPolygon(point, each.polygon),
    );
    return zone === undefined
      ? null
      : { id: zone.id, name: zone.name, city: zone.city };
  }

  /** Whether an active zone covers `point`. */
  async isCovered(point: GeoPoint): Promise<boolean> {
    return (await this.findZone(point)) !== null;
  }

  /**
   * The names of the zones with these ids, active or not, from the database (kitchens name
   * the zones they serve); unknown ids are left out.
   */
  zoneNamesOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, LocalizedText>> {
    return this.zones.namesOf(ids);
  }

  /** The cities served today: every city an active zone names, distinct, oldest zone first. */
  async cities(): Promise<string[]> {
    return [...new Set((await this.activeZones()).map((zone) => zone.city))];
  }
}
