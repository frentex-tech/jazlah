import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import { polygonFromGeoJSON } from '@infra/database/polygon-from-geo-json';
import { DbContext } from '@infra/database/db-context';
import { PrismaService } from '@infra/database/prisma.service';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { SeedCoverageZone } from '../prisma/seed/data/seed-coverage-zone.type';
import { seedCoverageZones } from '../prisma/seed/seed-coverage-zones';
import { seedId } from '../prisma/seed/seed-id';
import { SeedTally } from '../prisma/seed/seed-tally';
import { createHttpApp } from './support/create-http-app';

/** A square 0.2 degrees wide at (`latitude`, 47): longitude 47 is used by no other suite. */
function zone(key: string, latitude: number, isActive: boolean) {
  return {
    key,
    nameAr: 'منطقة تجربة',
    nameEn: 'Seed test zone',
    city: 'Seed test city',
    isActive,
    color: '#112233',
    polygon: {
      type: 'Polygon',
      coordinates: [
        [
          [47, latitude],
          [47.2, latitude],
          [47.2, latitude + 0.2],
          [47, latitude + 0.2],
          [47, latitude],
        ],
      ],
    },
  } as const satisfies SeedCoverageZone;
}

/**
 * The coverage zone seed on the real database: it creates each zone once and never
 * overrules an admin afterwards (DECISIONS.md, "The seed creates, it never resets").
 * It runs the seed's own function with its own zones, so the demo's cities are not
 * written to the shared test database.
 */
describe('Coverage zone seed (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const on = zone('seed-e2e-on', 13, true);
  const off = zone('seed-e2e-off', 14, false);
  const ids = [on, off].map((z) => seedId(`coverage-zone:${z.key}`));
  let invalidations = 0;

  const runSeed = async () => {
    const db = app.get(DbContext);
    await seedCoverageZones(
      {
        db,
        transactions: app.get(TransactionRunner),
        tally: new SeedTally(),
        coverageZonesCache: {
          invalidate: () => {
            invalidations += 1;
            return Promise.resolve();
          },
        },
      },
      [on, off],
    );
  };
  const wipe = async () => {
    await prisma.auditLog.deleteMany({ where: { entityId: { in: ids } } });
    await prisma.coverageZone.deleteMany({ where: { id: { in: ids } } });
  };
  const activeOf = async (id: string) =>
    (await prisma.coverageZone.findUnique({ where: { id } }))?.isActive;

  beforeAll(async () => {
    app = await createHttpApp();
    prisma = app.get(PrismaService);
    await wipe();
  });

  afterAll(async () => {
    if (app !== undefined) {
      await wipe();
      await app.close();
    }
  });

  it('inserts each zone as the seed has it, once, and drops the cache', async () => {
    await runSeed();

    expect(await activeOf(ids[0] ?? '')).toBe(true);
    expect(await activeOf(ids[1] ?? '')).toBe(false);
    expect(invalidations).toBe(1);
    expect(
      await prisma.auditLog.count({
        where: {
          action: 'seed.coverage-zone.seeded',
          entityId: { in: ids },
        },
      }),
    ).toBe(2);
  });

  it('leaves a zone an admin switched off, and one switched on, as they left it', async () => {
    await prisma.coverageZone.update({
      where: { id: ids[0] ?? '' },
      data: { isActive: false },
    });
    await prisma.coverageZone.update({
      where: { id: ids[1] ?? '' },
      data: { isActive: true, nameEn: 'Renamed by an admin' },
    });
    const before = invalidations;

    await runSeed();

    expect(await activeOf(ids[0] ?? '')).toBe(false);
    expect(await activeOf(ids[1] ?? '')).toBe(true);
    expect(
      (await prisma.coverageZone.findUnique({ where: { id: ids[1] ?? '' } }))
        ?.nameEn,
    ).toBe('Renamed by an admin');
    expect(invalidations).toBe(before);
  });

  it('does not bring back a zone an admin deleted', async () => {
    await prisma.coverageZone.delete({ where: { id: ids[0] ?? '' } });

    await runSeed();

    expect(
      await prisma.coverageZone.findUnique({ where: { id: ids[0] ?? '' } }),
    ).toBeNull();
    expect(await activeOf(ids[1] ?? '')).toBe(true);
  });

  it('leaves a zone that already exists as it is (a database seeded before the marker) and marks it', async () => {
    await wipe();
    await prisma.$executeRaw`
      INSERT INTO "coverage_zones" ("id", "name_ar", "name_en", "city", "polygon", "is_active", "color", "updated_at")
      VALUES (${ids[0] ?? ''}::uuid, 'قديمة', 'Old', 'Old city',
        ${polygonFromGeoJSON(on.polygon)}, false, '#445566', NOW())`;

    await runSeed();

    const existing = await prisma.coverageZone.findUnique({
      where: { id: ids[0] ?? '' },
    });
    expect(existing).toMatchObject({ nameEn: 'Old', isActive: false });
    expect(
      await prisma.auditLog.count({
        where: { action: 'seed.coverage-zone.seeded', entityId: ids[0] },
      }),
    ).toBe(1);
  });
});
