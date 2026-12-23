import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DbContext } from '@infra/database/db-context';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { UsersService } from '@modules/users';
import {
  DEVELOPMENT_KITCHEN_ID,
  seedKitchens,
} from '../prisma/seed/seed-kitchens';
import { SeedTally } from '../prisma/seed/seed-tally';
import { AuthClient } from './support/auth-client';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type KitchenBody = {
  id: string;
  name: { ar: string; en: string };
  status: string;
  zones: { id: string; name: { ar: string; en: string } }[];
  dishes: {
    id: string;
    name: { ar: string; en: string };
    servesPeople: number;
    isActive: boolean;
  }[];
  dailyCapacity: number;
  todayLoad: number;
  isFullToday: boolean;
  supervisor: { name: string } | null;
  usersCount: number;
};
type KitchenUserBody = {
  id: string;
  name: string;
  phone: string;
  isActive: boolean;
  lastSignInAt: string | null;
  invitedAt: string;
};
type ErrorBody = { code: string; details?: unknown };

/**
 * Kitchens and their users end to end (KIT-API-1, contract kitchens.md §5.2, §5.3, §5.8):
 * admin CRUD answering what the next GET answers, validation (capacity, the Saudi box),
 * KITCHEN_NAME_TAKEN, unknown zones and dishes, the `kitchens` area and audience, the
 * flag (FEATURE_DISABLED, while `/kitchen/me` keeps working with `kitchen: null`), an
 * invited user signing in to a kitchen named by `me`, deactivation refusing sign-in,
 * KITCHEN_ACCESS_ALREADY_HELD, the access check constraint and the seed. The flag is on
 * the shared settings row, so the suite runs in the serial phase and puts it back.
 */
describe('Kitchens (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let auth: AuthClient;
  let owner: TestUser;
  let savedFeatures: unknown = {};
  let zoneId: string;
  let dishId: string;
  const run = randomUUID().slice(0, 8);
  const kitchenIds: string[] = [];
  const roleIds: string[] = [];
  let names = 0;

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: new FakeStorageProvider() },
      ],
    });
    prisma = app.get(PrismaService);
    journey = new VendorJourney(app, sms, new FakeStorageProvider());
    auth = new AuthClient(app, sms);
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings?.features ?? {};
    await setFlag(true);
    owner = await journey.admin();
    // An inactive zone far from every other suite's points: no coverage check sees it.
    const zone = await http()
      .post('/v1/admin/coverage-zones')
      .set('Authorization', as(owner))
      .send({
        name: { ar: `منطقة مطابخ ${run}`, en: `Kitchens zone ${run}` },
        city: 'الرياض',
        isActive: false,
        polygon: {
          type: 'Polygon',
          coordinates: [
            [
              [52, 17.3],
              [52.1, 17.3],
              [52.1, 17.4],
              [52, 17.4],
              [52, 17.3],
            ],
          ],
        },
      })
      .expect(201);
    zoneId = (zone.body as { id: string }).id;
    const dish = await prisma.dish.create({
      data: {
        nameAr: `مندي ${run}`,
        nameEn: `Mandi ${run}`,
        servesPeople: 4,
        costHalalas: 9000,
      },
    });
    dishId = dish.id;
  });

  afterAll(async () => {
    if (app === undefined) return;
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: [...kitchenIds, zoneId] } },
    });
    await journey.cleanUp();
    await prisma.kitchen.deleteMany({ where: { id: { in: kitchenIds } } });
    await prisma.staffRole.deleteMany({ where: { id: { in: roleIds } } });
    await prisma.dish.deleteMany({ where: { id: dishId } });
    await prisma.coverageZone.deleteMany({ where: { id: zoneId } });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const setFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = jsonb_set("features", '{kitchens}', ${on ? 'true' : 'false'}::jsonb)
    WHERE "singleton"`;

  function body(overrides: Record<string, unknown> = {}) {
    names += 1;
    return {
      name: { ar: `مطبخ ${run} ${names}`, en: `Kitchen ${run} ${names}` },
      city: 'الرياض',
      address: 'طريق الملك فهد، حي العليا',
      location: { lat: 24.7136, lng: 46.6753 },
      phone: '0551234567',
      zoneIds: [zoneId],
      dishIds: [dishId],
      dailyCapacity: 40,
      ...overrides,
    };
  }

  async function create(
    overrides: Record<string, unknown> = {},
  ): Promise<KitchenBody> {
    const response = await http()
      .post('/v1/admin/kitchens')
      .set('Authorization', as(owner))
      .send(body(overrides))
      .expect(201);
    const kitchen = response.body as KitchenBody;
    kitchenIds.push(kitchen.id);
    return kitchen;
  }

  const read = async (id: string): Promise<KitchenBody> =>
    (
      await http()
        .get(`/v1/admin/kitchens/${id}`)
        .set('Authorization', as(owner))
        .expect(200)
    ).body as KitchenBody;

  const users = async (id: string): Promise<KitchenUserBody[]> =>
    (
      (
        await http()
          .get(`/v1/admin/kitchens/${id}/users`)
          .set('Authorization', as(owner))
          .expect(200)
      ).body as { items: KitchenUserBody[] }
    ).items;

  function invite(
    kitchenId: string,
    phone: string,
    name = 'سالم',
  ): request.Test {
    return http()
      .post(`/v1/admin/kitchens/${kitchenId}/users`)
      .set('Authorization', as(owner))
      .send({ name, phone });
  }

  it('creates, reads, lists and changes a kitchen, each answer as the next GET', async () => {
    const created = await create();
    expect(created).toMatchObject({
      phone: '+966551234567',
      status: 'active',
      zones: [
        {
          id: zoneId,
          name: { ar: `منطقة مطابخ ${run}`, en: `Kitchens zone ${run}` },
        },
      ],
      dishes: [
        {
          id: dishId,
          name: { ar: `مندي ${run}`, en: `Mandi ${run}` },
          servesPeople: 4,
          isActive: true,
        },
      ],
      dailyCapacity: 40,
      todayLoad: 0,
      isFullToday: false,
      supervisor: null,
      usersCount: 0,
    });
    expect(await read(created.id)).toEqual(created);

    const list = await http()
      .get('/v1/admin/kitchens?status=active&limit=50')
      .set('Authorization', as(owner))
      .expect(200);
    const items = (list.body as { items: KitchenBody[] }).items;
    expect(items.find((item) => item.id === created.id)).toEqual(created);

    const paused = await http()
      .patch(`/v1/admin/kitchens/${created.id}`)
      .set('Authorization', as(owner))
      .send({ city: 'جدة', status: 'paused', dishIds: [], phone: null })
      .expect(200);
    expect(paused.body).toMatchObject({
      city: 'جدة',
      status: 'paused',
      dishes: [],
      phone: null,
    });
    expect(await read(created.id)).toEqual(paused.body);
    const pausedList = await http()
      .get('/v1/admin/kitchens?status=paused&limit=50')
      .set('Authorization', as(owner))
      .expect(200);
    expect(
      (pausedList.body as { items: KitchenBody[] }).items.map(
        (item) => item.id,
      ),
    ).toContain(created.id);

    await http()
      .patch(`/v1/admin/kitchens/${created.id}`)
      .set('Authorization', as(owner))
      .send({ status: 'active' })
      .expect(200);
    const actions = await prisma.auditLog.findMany({
      where: { entityId: created.id },
      orderBy: { number: 'asc' },
      select: { action: true, entity: true },
    });
    expect(actions).toEqual([
      { action: 'kitchens.kitchen.created', entity: 'kitchen' },
      { action: 'kitchens.kitchen.updated', entity: 'kitchen' },
      { action: 'kitchens.kitchen.paused', entity: 'kitchen' },
      { action: 'kitchens.kitchen.resumed', entity: 'kitchen' },
    ]);
  });

  it('pages the list by name', async () => {
    await create();
    await create();
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const page = await http()
        .get('/v1/admin/kitchens')
        .query({ limit: 1, ...(cursor === null ? {} : { cursor }) })
        .set('Authorization', as(owner))
        .expect(200);
      const { items, nextCursor } = page.body as {
        items: KitchenBody[];
        nextCursor: string | null;
      };
      seen.push(...items.map((item) => item.name.ar));
      cursor = nextCursor;
    } while (cursor !== null);
    const sorted = (
      await prisma.kitchen.findMany({
        orderBy: [{ nameAr: 'asc' }, { id: 'asc' }],
        select: { nameAr: true },
      })
    ).map((row) => row.nameAr);
    expect(seen).toEqual(sorted);
  });

  it('refuses invalid input with VALIDATION_FAILED, a location outside Saudi Arabia on `location`', async () => {
    for (const dailyCapacity of [0, 501]) {
      const response = await http()
        .post('/v1/admin/kitchens')
        .set('Authorization', as(owner))
        .send(body({ dailyCapacity }))
        .expect(400);
      expect((response.body as ErrorBody).code).toBe('VALIDATION_FAILED');
    }
    const outside = await http()
      .post('/v1/admin/kitchens')
      .set('Authorization', as(owner))
      .send(body({ location: { lat: 30.0444, lng: 31.2357 } }))
      .expect(400);
    expect(outside.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'location', constraints: ['isInSaudiArabia'] }],
    });
  });

  it('refuses null on a field that cannot be cleared (VALIDATION_FAILED, nothing written)', async () => {
    const created = await create();
    for (const field of [
      'name',
      'city',
      'location',
      'zoneIds',
      'dishIds',
      'dailyCapacity',
      'status',
    ]) {
      const response = await http()
        .patch(`/v1/admin/kitchens/${created.id}`)
        .set('Authorization', as(owner))
        .send({ [field]: null })
        .expect(400);
      expect(response.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field }],
      });
    }
    const dish = await http()
      .post('/v1/admin/dishes')
      .set('Authorization', as(owner))
      .send({
        name: { ar: `طبق ${run}`, en: `Null dish ${run}` },
        servesPeople: 4,
        costHalalas: 9_000,
      })
      .expect(201);
    const dishId = (dish.body as { id: string }).id;
    for (const field of ['name', 'servesPeople', 'costHalalas', 'isActive']) {
      await http()
        .patch(`/v1/admin/dishes/${dishId}`)
        .set('Authorization', as(owner))
        .send({ [field]: null })
        .expect(400);
    }
    await prisma.dish.delete({ where: { id: dishId } });
  });

  it('refuses a name another kitchen has, whatever the case, naming the field', async () => {
    const first = await create();
    const sameAr = await http()
      .post('/v1/admin/kitchens')
      .set('Authorization', as(owner))
      .send(body({ name: { ar: first.name.ar, en: `Other ${run}` } }))
      .expect(409);
    expect(sameAr.body).toMatchObject({
      code: 'KITCHEN_NAME_TAKEN',
      details: { field: 'ar' },
    });
    const second = await create();
    const sameEn = await http()
      .patch(`/v1/admin/kitchens/${second.id}`)
      .set('Authorization', as(owner))
      .send({ name: { ar: `آخر ${run}`, en: first.name.en.toUpperCase() } })
      .expect(409);
    expect(sameEn.body).toMatchObject({
      code: 'KITCHEN_NAME_TAKEN',
      details: { field: 'en' },
    });
    expect(await read(second.id)).toMatchObject({ name: second.name });
  });

  it('answers NOT_FOUND for an unknown zone, dish or kitchen', async () => {
    const zone = await http()
      .post('/v1/admin/kitchens')
      .set('Authorization', as(owner))
      .send(body({ zoneIds: [randomUUID()] }))
      .expect(404);
    expect(zone.body).toMatchObject({
      code: 'NOT_FOUND',
      details: { field: 'zoneIds' },
    });
    const dish = await http()
      .post('/v1/admin/kitchens')
      .set('Authorization', as(owner))
      .send(body({ dishIds: [randomUUID()] }))
      .expect(404);
    expect(dish.body).toMatchObject({
      code: 'NOT_FOUND',
      details: { field: 'dishIds' },
    });
    await http()
      .patch(`/v1/admin/kitchens/${randomUUID()}`)
      .set('Authorization', as(owner))
      .send({ city: 'جدة' })
      .expect(404);
    await http()
      .get(`/v1/admin/kitchens/${randomUUID()}/users`)
      .set('Authorization', as(owner))
      .expect(404);
  });

  it('refuses an admin without the kitchens area, and other audiences', async () => {
    const role = await prisma.staffRole.create({
      data: {
        nameAr: `طلبات ${run}`,
        nameEn: `Orders ${run}`,
        permissions: ['orders'],
      },
    });
    roleIds.push(role.id);
    const phone = journey.phone('orders-admin');
    const user = await app.get(UsersService).grantAdminAccess(phone);
    await prisma.staffMember.create({
      data: { userId: user.id, name: 'سارة', roleId: role.id },
    });
    const admin = await journey.signIn(phone, 'admin');
    const denied = await http()
      .get('/v1/admin/kitchens')
      .set('Authorization', as(admin))
      .expect(403);
    expect((denied.body as ErrorBody).code).toBe('PERMISSION_DENIED');

    const customer = await journey.customer();
    const forbidden = await http()
      .get('/v1/admin/kitchens')
      .set('Authorization', as(customer))
      .expect(403);
    expect((forbidden.body as ErrorBody).code).toBe('FORBIDDEN');
    await http().get('/v1/admin/kitchens').expect(401);
  });

  it('invites a user who signs in to the kitchen that `me` names; deactivating refuses sign-in', async () => {
    const kitchen = await create();
    const phone = journey.phone('kitchen');
    const invited = await invite(kitchen.id, phone, 'سالم العتيبي').expect(201);
    expect(invited.body).toMatchObject({
      name: 'سالم العتيبي',
      isActive: true,
      lastSignInAt: null,
    });
    const user = invited.body as KitchenUserBody;
    expect(await users(kitchen.id)).toEqual([user]);
    expect(await read(kitchen.id)).toMatchObject({
      supervisor: { name: 'سالم العتيبي' },
      usersCount: 1,
    });

    const again = await invite(kitchen.id, phone).expect(409);
    expect((again.body as ErrorBody).code).toBe('STAFF_ALREADY_EXISTS');
    const other = await create();
    const held = await invite(other.id, phone).expect(409);
    expect((held.body as ErrorBody).code).toBe('KITCHEN_ACCESS_ALREADY_HELD');

    const signedIn = await journey.signIn(phone, 'kitchen');
    const me = await http()
      .get('/v1/kitchen/me')
      .set('Authorization', as(signedIn))
      .expect(200);
    expect(me.body).toMatchObject({
      userId: user.id,
      audience: 'kitchen',
      organisationId: kitchen.id,
      kitchen: { id: kitchen.id, name: kitchen.name, status: 'active' },
    });
    const [afterSignIn] = await users(kitchen.id);
    expect(afterSignIn?.lastSignInAt).not.toBeNull();

    const deactivated = await http()
      .patch(`/v1/admin/kitchens/${kitchen.id}/users/${user.id}`)
      .set('Authorization', as(owner))
      .send({ isActive: false })
      .expect(200);
    expect(deactivated.body).toMatchObject({ isActive: false });
    expect(await users(kitchen.id)).toEqual([deactivated.body]);
    expect(await read(kitchen.id)).toMatchObject({
      supervisor: null,
      usersCount: 0,
    });
    await journey.refresh(signedIn.refreshToken).expect(401);
    const sessions = await prisma.authSession.findMany({
      where: { userId: user.id, audience: 'kitchen' },
      select: { revocationReason: true },
    });
    expect(sessions).toEqual([{ revocationReason: 'access_lost' }]);

    const reactivated = await http()
      .patch(`/v1/admin/kitchens/${kitchen.id}/users/${user.id}`)
      .set('Authorization', as(owner))
      .send({ isActive: true })
      .expect(200);
    expect(await users(kitchen.id)).toEqual([reactivated.body]);
    const actions = await prisma.auditLog.findMany({
      where: { entityId: user.id, action: { startsWith: 'kitchens.' } },
      orderBy: { number: 'asc' },
      select: { action: true, entity: true },
    });
    expect(actions).toEqual([
      { action: 'kitchens.user.added', entity: 'kitchen_user' },
      { action: 'kitchens.user.deactivated', entity: 'kitchen_user' },
      { action: 'kitchens.user.reactivated', entity: 'kitchen_user' },
    ]);
  });

  it('refuses the code of a deactivated kitchen user', async () => {
    const kitchen = await create();
    const phone = journey.phone('kitchen-off');
    const user = (await invite(kitchen.id, phone).expect(201))
      .body as KitchenUserBody;
    await http()
      .patch(`/v1/admin/kitchens/${kitchen.id}/users/${user.id}`)
      .set('Authorization', as(owner))
      .send({ isActive: false })
      .expect(200);

    await auth.requestCode(phone, 'kitchen').expect(200);
    const refused = await auth.verify(phone, '000000', 'kitchen').expect(422);
    expect((refused.body as ErrorBody).code).toBe('OTP_INVALID');
  });

  it('answers FEATURE_DISABLED while the flag is off, and `me` and logout-all still work with kitchen null', async () => {
    const kitchen = await create();
    const phone = journey.phone('kitchen-flag');
    await invite(kitchen.id, phone).expect(201);
    const signedIn = await journey.signIn(phone, 'kitchen');
    await setFlag(false);
    try {
      const off = await http()
        .get('/v1/admin/kitchens')
        .set('Authorization', as(owner))
        .expect(404);
      expect(off.body).toMatchObject({ code: 'FEATURE_DISABLED' });
      const me = await http()
        .get('/v1/kitchen/me')
        .set('Authorization', as(signedIn))
        .expect(200);
      expect(me.body).toMatchObject({
        organisationId: kitchen.id,
        kitchen: null,
      });
      await http()
        .post('/v1/kitchen/auth/logout-all')
        .set('Authorization', as(signedIn))
        .expect(204);
    } finally {
      await setFlag(true);
    }
  });

  it('refuses an active kitchen access without a kitchen (the backfill rule)', async () => {
    const phone = journey.phone('kitchen-check');
    const user = await prisma.user.create({ data: { phone } });
    await expect(
      prisma.userAccess.create({
        data: { userId: user.id, audience: 'kitchen' },
      }),
    ).rejects.toThrow(/user_access_organisation_check/);
    await prisma.userAccess.create({
      data: { userId: user.id, audience: 'kitchen', deactivatedAt: new Date() },
    });
    const rows = await prisma.$queryRaw<{ count: bigint }[]>`
      SELECT count(*) AS "count" FROM "user_access"
      WHERE "audience" = 'kitchen' AND "kitchen_id" IS NULL AND "deactivated_at" IS NULL`;
    expect(Number(rows[0]?.count)).toBe(0);
  });

  it('seeds the development kitchen once and points the accounts at it, reactivating a backfilled access', async () => {
    const kitchenUser = await prisma.user.create({
      data: { phone: journey.phone('seed-kitchen') },
    });
    const allPanels = await prisma.user.create({
      data: { phone: journey.phone('seed-all') },
    });
    // As migration 20261223000100 left it: deactivated, no kitchen.
    await prisma.userAccess.create({
      data: {
        userId: kitchenUser.id,
        audience: 'kitchen',
        deactivatedAt: new Date(),
      },
    });
    kitchenIds.push(DEVELOPMENT_KITCHEN_ID);
    const seeded = new Map([
      ['dev-kitchen', kitchenUser.id],
      ['dev-all-panels', allPanels.id],
    ]);
    const context = { db: app.get(DbContext), tally: new SeedTally() };
    await seedKitchens(context, seeded);
    await seedKitchens(context, seeded);

    expect(
      await prisma.kitchen.count({ where: { id: DEVELOPMENT_KITCHEN_ID } }),
    ).toBe(1);
    const accesses = await prisma.userAccess.findMany({
      where: { userId: { in: [kitchenUser.id, allPanels.id] } },
      select: { kitchenId: true, deactivatedAt: true },
    });
    expect(accesses).toEqual([
      { kitchenId: DEVELOPMENT_KITCHEN_ID, deactivatedAt: null },
      { kitchenId: DEVELOPMENT_KITCHEN_ID, deactivatedAt: null },
    ]);
    expect(context.tally.lines().join('\n')).not.toMatch(/left it as it is/);
  });
});
