import { polygonFromGeoJSON } from '@infra/database/polygon-from-geo-json';
import { SEED_COVERAGE_ZONES } from './data/coverage-zones.constants';
import type { SeedCoverageZone } from './data/seed-coverage-zone.type';
import type { SeedContext } from './seed-context.type';
import { seedId } from './seed-id';
import { seedTime } from './seed-time';

/** The audit entry that says the seed has handled one zone once (`entityId` is the zone's id). */
export const COVERAGE_ZONE_SEEDED_ACTION = 'seed.coverage-zone.seeded';

/**
 * The sample coverage zones, each handled once, ever. The first time the seed meets a
 * zone it inserts it when its id is free (ON CONFLICT DO NOTHING; a zone that exists
 * already is left exactly as it is) and writes a `seed.coverage-zone.seeded` audit entry
 * in the same transaction: that entry is the "seeded once" marker. From then on the seed
 * never touches the zone again: an admin who switched it on or off, edited it or deleted
 * it is not overruled by a later start (DECISIONS.md, "The seed creates, it never
 * resets"). The marker is a per-zone audit row, so no table is added; the audit log is
 * append-only and nothing deletes from it. Raw SQL with the geo helper, as the coverage
 * module writes polygons. When a zone was inserted, the active zones cache is
 * invalidated as CoverageZonesService does after a change, so a running API reads the
 * new list. `zones` is the demo's cities; a test passes its own.
 */
export async function seedCoverageZones(
  context: Pick<
    SeedContext,
    'db' | 'transactions' | 'tally' | 'coverageZonesCache'
  >,
  zones: readonly SeedCoverageZone[] = SEED_COVERAGE_ZONES,
): Promise<void> {
  const { db, transactions, tally } = context;
  let inserted = false;
  for (const [index, zone] of zones.entries()) {
    const id = seedId(`coverage-zone:${zone.key}`);
    const done = await db.client.auditLog.count({
      where: { action: COVERAGE_ZONE_SEEDED_ACTION, entityId: id },
    });
    if (done > 0) {
      tally.one('coverage zones', false);
      continue;
    }
    const created = await transactions.run(async () => {
      const rows = await db.client.$executeRaw`
        INSERT INTO "coverage_zones"
          ("id", "name_ar", "name_en", "city", "polygon", "is_active", "color", "created_at", "updated_at")
        VALUES (${id}::uuid, ${zone.nameAr}, ${zone.nameEn},
          ${zone.city}, ${polygonFromGeoJSON(zone.polygon)}, ${zone.isActive}, ${zone.color},
          ${seedTime(200 + index)}, ${seedTime(200 + index)})
        ON CONFLICT ("id") DO NOTHING`;
      await db.client.auditLog.create({
        data: {
          actorId: null,
          action: COVERAGE_ZONE_SEEDED_ACTION,
          entity: 'coverage_zone',
          entityId: id,
          metadata: { inserted: rows === 1 },
        },
      });
      return rows === 1;
    });
    tally.one('coverage zones', created);
    inserted ||= created;
  }
  if (inserted) {
    await context.coverageZonesCache.invalidate();
  }
}
