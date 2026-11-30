import { polygonFromGeoJSON } from '@infra/database/polygon-from-geo-json';
import { SEED_COVERAGE_ZONES } from './data/coverage-zones.constants';
import type { SeedContext } from './seed-context.type';
import { seedId } from './seed-id';
import { seedTime } from './seed-time';

/**
 * The sample coverage zones, each inserted only when its id is free (ON CONFLICT DO
 * NOTHING), then its `isActive` set to the seed's when it differs: the demo's cities
 * hold on every staging start (Makkah and Taif on, Riyadh off), while a polygon or name
 * an admin edited stays. Raw SQL with the geo helper, as the coverage module writes
 * polygons. When anything changed, the active zones cache is invalidated as
 * CoverageZonesService does after a change, so a running API reads the new list.
 */
export async function seedCoverageZones(context: SeedContext): Promise<void> {
  const { db, tally } = context;
  let changed = false;
  for (const [index, zone] of SEED_COVERAGE_ZONES.entries()) {
    const created = await db.client.$executeRaw`
      INSERT INTO "coverage_zones"
        ("id", "name_ar", "name_en", "city", "polygon", "is_active", "color", "created_at", "updated_at")
      VALUES (${seedId(`coverage-zone:${zone.key}`)}::uuid, ${zone.nameAr}, ${zone.nameEn},
        ${zone.city}, ${polygonFromGeoJSON(zone.polygon)}, ${zone.isActive}, ${zone.color},
        ${seedTime(200 + index)}, ${seedTime(200 + index)})
      ON CONFLICT ("id") DO NOTHING`;
    tally.one('coverage zones', created === 1);
    const switched = await db.client.$executeRaw`
      UPDATE "coverage_zones" SET "is_active" = ${zone.isActive}, "updated_at" = NOW()
      WHERE "id" = ${seedId(`coverage-zone:${zone.key}`)}::uuid AND "is_active" <> ${zone.isActive}`;
    if (switched === 1) {
      tally.note(
        `coverage zone ${zone.key} switched ${zone.isActive ? 'on' : 'off'}`,
      );
    }
    changed ||= created === 1 || switched === 1;
  }
  if (changed) {
    await context.coverageZonesCache.invalidate();
  }
}
