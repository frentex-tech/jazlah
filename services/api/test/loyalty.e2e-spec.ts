import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CatalogJourney } from './support/catalog-journey';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type PointsBody = { balancePoints: number; balanceValueHalalas: number };

/**
 * Loyalty points end to end (LOY-API-1): the customer's reads, the admin's rules and
 * adjustments with their refusals, and concurrent debits that never overdraw the
 * balance and leave it equal to the sum of the ledger. The rules row is this suite's
 * alone; it and the `loyalty` flag (on the shared settings row, so the suite runs in the
 * serial phase) are put back as they were.
 */
describe('Loyalty (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  let customer: TestUser;
  let catalog: CatalogJourney;
  let savedRules: unknown;
  let savedFeatures: unknown = {};

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
      ],
    });
    prisma = app.get(PrismaService);
    journey = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, journey);
    savedRules = await prisma.loyaltySettings.findUnique({
      where: { singleton: true },
    });
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings?.features ?? {};
    await setLoyaltyFlag(true);
    admin = await journey.admin();
    customer = await journey.customer('loyalty');
  });

  afterAll(async () => {
    if (app === undefined) return;
    const userIds = [customer?.userId, admin?.userId].filter(
      (id): id is string => id !== undefined,
    );
    // The ledger is insert-only in the application; a test removes its own rows.
    await prisma.pointsTransaction.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.pointsAccount.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.auditLog.deleteMany({
      where: { action: { startsWith: 'loyalty.' }, actorId: admin?.userId },
    });
    await prisma.loyaltySettings.deleteMany({});
    if (savedRules !== null)
      await prisma.loyaltySettings.create({
        data: savedRules as Parameters<
          typeof prisma.loyaltySettings.create
        >[0]['data'],
      });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await catalog.cleanUp();
    await journey.cleanUp();
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const setLoyaltyFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = jsonb_set("features", '{loyalty}', ${on ? 'true' : 'false'}::jsonb)
    WHERE "singleton"`;
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const adjust = (
    body: Record<string, unknown>,
    key: string = randomUUID(),
    userId = customer.userId,
  ) =>
    http()
      .post(`/v1/admin/customers/${userId}/points/adjustments`)
      .set('Authorization', as(admin))
      .set('Idempotency-Key', key)
      .send(body);

  it('answers parallel settings reads with no settings row (QA U-1, #338)', async () => {
    await prisma.loyaltySettings.deleteMany({});
    const statuses = await Promise.all(
      Array.from({ length: 5 }, () =>
        http()
          .get('/v1/admin/loyalty/settings')
          .set('Authorization', as(admin))
          .then(({ status }) => status),
      ),
    );
    expect(statuses).toEqual([200, 200, 200, 200, 200]);
  });

  it('answers a new customer zero points and the default rules', async () => {
    const res = await http()
      .get('/v1/customer/points')
      .set('Authorization', as(customer))
      .expect(200);
    expect(res.body).toMatchObject({
      balancePoints: 0,
      balanceValueHalalas: 0,
      expiringPoints: 0,
      expiringAt: null,
      tier: {
        current: 'silver',
        nextTier: 'gold',
        pointsToNext: 5_000,
        earnedPoints12m: 0,
        nextThreshold: 5_000,
      },
      pointsPerRiyal: 1,
      halalasPerPoint: 1,
    });
  });

  it('refuses the customer routes while the loyalty flag is off, and keeps the admin ones open', async () => {
    await setLoyaltyFlag(false);
    try {
      for (const path of [
        '/v1/customer/points',
        '/v1/customer/points/transactions',
      ]) {
        const res = await http()
          .get(path)
          .set('Authorization', as(customer))
          .expect(404);
        expect(res.body).toMatchObject({
          code: 'FEATURE_DISABLED',
          details: { feature: 'loyalty' },
        });
      }
      // The admin sets loyalty up before launch: its routes stay open (QA-9, #603).
      for (const path of [
        '/v1/admin/loyalty/settings',
        '/v1/admin/loyalty/tiers',
        `/v1/admin/customers/${customer.userId}/points`,
      ]) {
        await http().get(path).set('Authorization', as(admin)).expect(200);
      }
    } finally {
      await setLoyaltyFlag(true);
    }
  });

  it('refuses the customer routes without a customer token', async () => {
    await http().get('/v1/customer/points').expect(401);
    await http()
      .get('/v1/customer/points')
      .set('Authorization', as(admin))
      .expect(403);
  });

  it('saves the rules, refuses invalid ones, and values points at the new rate', async () => {
    const older = {
      pointsPerRiyal: 2,
      halalasPerPoint: 5,
      minimumRedeemPoints: 100,
      maxRedeemPercent: 40,
      expiryDays: 180,
      storyPublishedPoints: 10,
      ratingPoints: 5,
      referralPoints: 50,
    };
    const rules = { ...older, charityContributionPoints: 5 };
    await http()
      .put('/v1/admin/loyalty/settings')
      .set('Authorization', as(admin))
      .send({ ...rules, expiryDays: 1 })
      .expect(400);

    const saved = await http()
      .put('/v1/admin/loyalty/settings')
      .set('Authorization', as(admin))
      .send(rules)
      .expect(200);
    expect(saved.body).toEqual(rules);
    expect(
      await prisma.auditLog.count({
        where: { actorId: admin.userId, action: 'loyalty.settings.updated' },
      }),
    ).toBe(1);
    const read = await http()
      .get('/v1/admin/loyalty/settings')
      .set('Authorization', as(admin))
      .expect(200);
    expect(read.body).toEqual(rules);
    const again = await http()
      .put('/v1/admin/loyalty/settings')
      .set('Authorization', as(admin))
      .send({ ...older, ratingPoints: 6 })
      .expect(200);
    expect(again.body).toEqual({ ...rules, ratingPoints: 6 });
  });

  it('shows the points a product’s cheapest order earns at today’s rate, none while the flag is off (LOY-API-1, QA6 H-1)', async () => {
    const options = await catalog.options(admin);
    const { owner, vendorId } = await journey.approvedVendor('loyalty-points');
    // Each from 950.00 SAR (the journey's one size); its one cutting (+15.00) is required,
    // so the cheapest order is 965.00. Separate products, as the detail is cached a while.
    const [shown, uncut, hidden] = [
      await catalog.published(owner, admin, options),
      await catalog.published(owner, admin, options, { cuttings: [] }),
      await catalog.published(owner, admin, options),
    ];
    await http()
      .put('/v1/admin/loyalty/settings')
      .set('Authorization', as(admin))
      .send({
        pointsPerRiyal: 2,
        halalasPerPoint: 5,
        minimumRedeemPoints: 100,
        maxRedeemPercent: 40,
        expiryDays: 180,
        storyPublishedPoints: 10,
        ratingPoints: 5,
        referralPoints: 50,
        charityContributionPoints: 5,
      })
      .expect(200);
    const product = async (id: string) =>
      (await http().get(`/v1/public/products/${id}`).expect(200)).body as {
        minPriceHalalas: number;
        pointsToEarn: number | null;
      };

    // 2 points per riyal: what an order of 965.00 earns once delivered, not the 950.00 from-price.
    expect(await product(shown)).toMatchObject({
      minPriceHalalas: 95_000,
      pointsToEarn: 1930,
    });
    expect(await product(uncut)).toMatchObject({
      minPriceHalalas: 95_000,
      pointsToEarn: 1900,
    });
    const cards = await http()
      .get('/v1/public/products')
      .query({ vendorId })
      .expect(200);
    expect(
      (cards.body as { items: { pointsToEarn: number | null }[] }).items.map(
        (card) => card.pointsToEarn,
      ),
    ).toEqual([1930, 1900, 1930]);

    await setLoyaltyFlag(false);
    try {
      expect((await product(hidden)).pointsToEarn).toBeNull();
    } finally {
      await setLoyaltyFlag(true);
    }
  });

  it('sets the tier thresholds apart from the rules, and the customer’s tier follows', async () => {
    const tiers = () =>
      http().put('/v1/admin/loyalty/tiers').set('Authorization', as(admin));
    const refused = await tiers()
      .send({ goldTierPoints: 3_000, platinumTierPoints: 3_000 })
      .expect(400);
    expect(refused.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'platinumTierPoints', constraints: ['aboveGold'] }],
    });
    await http()
      .get('/v1/admin/loyalty/tiers')
      .set('Authorization', as(customer))
      .expect(403);
    const rulesBefore = (
      await http()
        .get('/v1/admin/loyalty/settings')
        .set('Authorization', as(admin))
        .expect(200)
    ).body as unknown;
    const saved = await tiers()
      .send({ goldTierPoints: 3_000, platinumTierPoints: 9_000 })
      .expect(200);
    expect(saved.body).toEqual({
      goldTierPoints: 3_000,
      platinumTierPoints: 9_000,
    });
    expect(
      (
        await http()
          .get('/v1/admin/loyalty/tiers')
          .set('Authorization', as(admin))
          .expect(200)
      ).body,
    ).toEqual({ goldTierPoints: 3_000, platinumTierPoints: 9_000 });
    expect(
      (
        await http()
          .get('/v1/admin/loyalty/settings')
          .set('Authorization', as(admin))
          .expect(200)
      ).body,
    ).toEqual(rulesBefore);
    const points = await http()
      .get('/v1/customer/points')
      .set('Authorization', as(customer))
      .expect(200);
    expect((points.body as { tier: unknown }).tier).toMatchObject({
      nextTier: expect.any(String) as string,
    });
    expect(
      await prisma.auditLog.count({
        where: { actorId: admin.userId, action: 'loyalty.tiers.updated' },
      }),
    ).toBe(1);
  });

  it('credits once per key, audits it, and shows it in both histories', async () => {
    const key = randomUUID();
    const body = { type: 'credit', points: 200, reason: 'تعويض عن تأخير' };
    const first = await adjust(body, key).expect(201);
    const again = await adjust(body, key).expect(201);
    expect((first.body as PointsBody).balancePoints).toBe(200);
    expect(again.body).toEqual(first.body);
    const mine = await http()
      .get('/v1/customer/points/transactions')
      .set('Authorization', as(customer))
      .expect(200);
    expect(mine.body).toMatchObject({
      items: [{ type: 'admin_credit', points: 200, balanceAfterPoints: 200 }],
      nextCursor: null,
    });
    const theirs = await http()
      .get(`/v1/admin/customers/${customer.userId}/points/transactions`)
      .set('Authorization', as(admin))
      .expect(200);
    expect(theirs.body).toEqual(mine.body);
    expect(
      await prisma.auditLog.count({
        where: { action: 'loyalty.points.adjusted', actorId: admin.userId },
      }),
    ).toBe(1);
  });

  it('refuses a debit beyond the balance, a missing key and an unknown customer', async () => {
    const res = await adjust({
      type: 'debit',
      points: 100_000,
      reason: 'تصحيح',
    }).expect(409);
    expect(res.body).toMatchObject({
      code: 'POINTS_INSUFFICIENT',
      details: { balancePoints: 200 },
    });
    await http()
      .post(`/v1/admin/customers/${customer.userId}/points/adjustments`)
      .set('Authorization', as(admin))
      .send({ type: 'credit', points: 1, reason: 'بدون مفتاح' })
      .expect(400);
    await adjust(
      { type: 'credit', points: 1, reason: 'غير موجود' },
      randomUUID(),
      randomUUID(),
    ).expect(404);
    // An admin's own account is not a customer's (M-17).
    await adjust(
      { type: 'credit', points: 1, reason: 'حساب موظف' },
      randomUUID(),
      admin.userId,
    ).expect(404);
    await http()
      .get(`/v1/admin/customers/${admin.userId}/points`)
      .set('Authorization', as(admin))
      .expect(404);
  });

  it('never overdraws under concurrent debits, and the balance equals the ledger', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        adjust({ type: 'debit', points: 50, reason: 'سحب متزامن' }),
      ),
    );
    expect(results.map((res) => res.status).sort()).toEqual([
      201, 201, 201, 201, 409,
    ]);
    const account = await prisma.pointsAccount.findUnique({
      where: { userId: customer.userId },
    });
    const { _sum } = await prisma.pointsTransaction.aggregate({
      where: { userId: customer.userId },
      _sum: { points: true },
    });
    expect(account?.balancePoints).toBe(0);
    expect(_sum.points).toBe(0);
  });

  it('answers the programme summary', async () => {
    const res = await http()
      .get('/v1/admin/loyalty/summary')
      .set('Authorization', as(admin))
      .expect(200);
    expect(res.body).toMatchObject({
      issuedPoints: expect.any(Number) as number,
      outstandingPoints: expect.any(Number) as number,
      membersCount: expect.any(Number) as number,
    });
  });
});
