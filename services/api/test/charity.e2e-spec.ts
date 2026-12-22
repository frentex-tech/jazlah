import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { PrismaService } from '@infra/database/prisma.service';
import {
  FAKE_PAYMENT_SESSIONS,
  FakePaymentProvider,
} from '@integrations/payments/testing';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type SacrificeBody = {
  id: string;
  status: string;
  totalShares: number;
  remainingShares: number;
  maxSharesPerContribution: number;
  priceHalalasPerShare: number;
  executedAt?: string | null;
  slaughteredAt?: string | null;
  distributionArea?: { ar: string; en: string } | null;
  familiesServed?: number | null;
  proof?: { kind: string; url: string }[];
};
type ContributionBody = {
  id: string;
  status: string;
  shares: number;
  amountHalalas: number;
  sacrifice: SacrificeBody;
};
type PurchaseBody = {
  contribution: ContributionBody;
  payment: {
    id: string;
    amountHalalas: number;
    nextAction: { redirectUrl: string; returnUrl: string } | null;
  } | null;
};

/**
 * Sahm Al-Khair end to end (CHR-API-1 PR A): admins open batches and set the rules,
 * customers buy shares and pay through the fake provider's webhook (earning the loyalty
 * bonus once while `loyalty` is on), the last shares are
 * never sold twice under concurrent purchases, holds end, and the report adds up. The
 * `charity` flag (on the shared settings row, so the suite runs in the serial phase) and
 * the charity rules row are put back as they were; the suite deletes the sacrifices it
 * created. Executing a full batch stores its proof and leaves one notification fact per
 * paid contributor in the outbox (deleted afterwards).
 */
describe('Sahm Al-Khair (e2e)', () => {
  const clock = new TestClock();
  const fake = new FakePaymentProvider();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  let customer: TestUser;
  let other: TestUser;
  /** More buyers for the race: each customer keeps one unpaid hold (QA M-4). */
  const racers: TestUser[] = [];
  let savedRules: unknown;
  let savedFeatures: unknown = {};
  let config: PaymentsConfig;
  let existingSacrificeIds: string[] = [];

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    config = {
      activeProvider: 'fake',
      deploymentEnv: 'development',
      publicBaseUrl: 'http://localhost',
      webBaseUrl: 'https://shop.example',
    };
    app = await createHttpApp({
      overrides: [
        { provide: CLOCK, useValue: clock },
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        { provide: FAKE_PAYMENT_SESSIONS, useValue: fake },
        { provide: paymentsConfig.KEY, useValue: config },
      ],
    });
    prisma = app.get(PrismaService);
    await app.listen(0, '127.0.0.1');
    config.publicBaseUrl = await app.getUrl();
    journey = new VendorJourney(app, sms, storage);
    existingSacrificeIds = (
      await prisma.charitySacrifice.findMany({ select: { id: true } })
    ).map(({ id }) => id);
    savedRules = await prisma.charitySettings.findUnique({
      where: { singleton: true },
    });
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings?.features ?? {};
    await setCharityFlag(true);
    admin = await journey.admin();
    customer = await journey.customer('charity');
    other = await journey.customer('charity-other');
    await http()
      .patch('/v1/customer/profile')
      .set('Authorization', as(customer))
      .send({ fullName: 'سارة العلي' })
      .expect(200);
  });

  afterAll(async () => {
    if (app === undefined) return;
    const userIds = [
      customer?.userId,
      other?.userId,
      ...racers.map((racer) => racer.userId),
    ].filter((id): id is string => id !== undefined);
    const contributions = await prisma.charityContribution.findMany({
      where: { userId: { in: userIds } },
      select: { id: true },
    });
    const payment = {
      charityContributionId: { in: contributions.map(({ id }) => id) },
    };
    const attempts = await prisma.payment.findMany({
      where: payment,
      select: { id: true },
    });
    // The payment ledger is insert-only in the application; a test removes its own rows.
    await prisma.refund.deleteMany({ where: { payment } });
    await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
    await prisma.paymentEvent.deleteMany({ where: { payment } });
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: attempts.map(({ id }) => id) } },
    });
    await prisma.payment.deleteMany({ where: payment });
    await prisma.charityContribution.deleteMany({
      where: { userId: { in: userIds } },
    });
    // The wallet ledger is insert-only in the application; a test removes its own rows.
    await prisma.walletTransaction.deleteMany({
      where: { wallet: { userId: { in: userIds } } },
    });
    await prisma.wallet.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.auditLog.deleteMany({ where: { entityId: { in: userIds } } });
    // The points ledger is insert-only in the application; a test removes its own rows.
    await prisma.pointsTransaction.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.pointsAccount.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.idempotencyKey.deleteMany({
      where: {
        operation: 'charity-contribution',
        OR: userIds.map((id) => ({ key: { startsWith: `${id}:` } })),
      },
    });
    const created = await prisma.charitySacrifice.findMany({
      where: { id: { notIn: existingSacrificeIds } },
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: { action: { startsWith: 'charity.' }, actorId: admin?.userId },
    });
    // Facts the notifications worker would turn into inbox items; none runs in this suite.
    for (const userId of userIds)
      await prisma.outboxEvent.deleteMany({
        where: {
          topic: 'notifications.transactional',
          payload: { path: ['userId'], equals: userId },
        },
      });
    await prisma.charitySacrificeProof.deleteMany({
      where: { sacrificeId: { in: created.map(({ id }) => id) } },
    });
    await prisma.charitySacrifice.deleteMany({
      where: { id: { in: created.map(({ id }) => id) } },
    });
    await prisma.charitySettings.deleteMany({});
    if (savedRules !== null)
      await prisma.charitySettings.create({
        data: savedRules as Parameters<
          typeof prisma.charitySettings.create
        >[0]['data'],
      });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await journey.cleanUp();
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const setFlag = (
    flag: 'charity' | 'loyalty' | 'wallet',
    on: boolean,
  ) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = jsonb_set("features", ARRAY[${flag}]::text[], ${on ? 'true' : 'false'}::jsonb)
    WHERE "singleton"`;
  const setCharityFlag = (on: boolean) => setFlag('charity', on);
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;

  async function openSacrifice(totalShares = 7): Promise<SacrificeBody> {
    const res = await http()
      .post('/v1/admin/charity/sacrifices')
      .set('Authorization', as(admin))
      .send({ animal: 'camel', totalShares, priceHalalasPerShare: 120_000 })
      .expect(201);
    return res.body as SacrificeBody;
  }

  function buy(
    sacrificeId: string,
    shares: number,
    options: {
      key?: string;
      user?: TestUser;
      method?: string;
      channel?: 'app' | 'web';
      locale?: 'ar' | 'en';
    } = {},
  ) {
    return http()
      .post('/v1/customer/charity/contributions')
      .set('Authorization', as(options.user ?? customer))
      .set('Idempotency-Key', options.key ?? randomUUID())
      .send({
        sacrificeId,
        shares,
        intention: 'on_behalf',
        onBehalfOf: 'والدي رحمه الله',
        paymentMethod: options.method ?? 'mada',
        ...(options.channel !== undefined ? { channel: options.channel } : {}),
        ...(options.locale !== undefined ? { locale: options.locale } : {}),
      });
  }

  function capture(paymentId: string) {
    const callback = fake.resolve(paymentId, 'captured');
    if (callback === null) throw new Error('Missing fake session');
    return http()
      .post('/v1/webhooks/payments/fake')
      .set('Content-Type', 'application/json')
      .set(
        'x-fake-payment-signature',
        callback.headers['x-fake-payment-signature'],
      )
      .send(callback.rawBody.toString('utf8'));
  }

  const publicSacrifice = async (id: string) =>
    (await http().get(`/v1/public/charity/sacrifices/${id}`).expect(200))
      .body as SacrificeBody;

  it('refuses the public and customer routes while the charity flag is off', async () => {
    await setCharityFlag(false);
    try {
      const res = await http().get('/v1/public/charity/sacrifices').expect(404);
      expect(res.body).toMatchObject({
        code: 'FEATURE_DISABLED',
        details: { feature: 'charity' },
      });
      await http().get('/v1/public/charity/stats').expect(404);
      await http()
        .get('/v1/customer/charity/contributions')
        .set('Authorization', as(customer))
        .expect(404);
      // Admins prepare batches before launch.
      await http()
        .get('/v1/admin/charity/settings')
        .set('Authorization', as(admin))
        .expect(200);
    } finally {
      await setCharityFlag(true);
    }
  });

  it('opens a batch by hand, audited, and shows it on sale', async () => {
    const sacrifice = await openSacrifice();
    expect(sacrifice).toMatchObject({
      status: 'open',
      totalShares: 7,
      remainingShares: 7,
      maxSharesPerContribution: 7,
      priceHalalasPerShare: 120_000,
    });
    const audit = await prisma.auditLog.count({
      where: { action: 'charity.sacrifice.created', entityId: sacrifice.id },
    });
    expect(audit).toBe(1);
    const open = await http()
      .get('/v1/public/charity/sacrifices?status=open')
      .expect(200);
    expect((open.body as { items: SacrificeBody[] }).items).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: sacrifice.id })]),
    );
  });

  it('keeps one unpaid hold per customer, so nobody can block a batch (QA M-4)', async () => {
    const sacrifice = await openSacrifice();
    const held = [];
    for (const shares of [2, 2, 3]) {
      held.push(
        ((await buy(sacrifice.id, shares).expect(201)).body as PurchaseBody)
          .contribution,
      );
    }
    // Only the last 3 shares are still held, so another customer can buy the other 4.
    const bought = (await buy(sacrifice.id, 4, { user: other }).expect(201))
      .body as PurchaseBody;
    expect(bought.contribution.sacrifice).toMatchObject({ remainingShares: 0 });
    const statuses = await prisma.charityContribution.findMany({
      where: { id: { in: held.map((one) => one.id) } },
      select: { id: true, status: true },
    });
    expect(
      held.map((one) => statuses.find((row) => row.id === one.id)?.status),
    ).toEqual(['failed', 'failed', 'pending_payment']);
  });

  it('holds the shares while the customer pays, answers a retry the same, and marks them paid on the webhook', async () => {
    const sacrifice = await openSacrifice();
    const key = randomUUID();
    const first = (await buy(sacrifice.id, 2, { key }).expect(201))
      .body as PurchaseBody;
    expect(first.contribution).toMatchObject({
      status: 'pending_payment',
      shares: 2,
      amountHalalas: 240_000,
      sacrifice: { remainingShares: 5 },
    });
    expect(first.payment).toMatchObject({ amountHalalas: 240_000 });
    expect(first.payment?.nextAction?.returnUrl).toContain(
      `/return/charity/${first.contribution.id}`,
    );
    // The fake's return page answers on staging, where the fake is the provider (QA M-5).
    await http()
      .get(new URL(first.payment?.nextAction?.returnUrl ?? '').pathname)
      .expect(200);
    const again = (await buy(sacrifice.id, 2, { key }).expect(201))
      .body as PurchaseBody;
    // The same key with another body is not a retry (QA 7).
    const reused = await buy(sacrifice.id, 3, { key }).expect(422);
    expect((reused.body as { code: string }).code).toBe(
      'IDEMPOTENCY_KEY_REUSED',
    );
    expect(again.contribution.id).toBe(first.contribution.id);

    await setFlag('loyalty', true);
    await capture(first.payment!.id).expect(200);
    await capture(first.payment!.id).expect(200);
    const bonus = await prisma.pointsTransaction.findMany({
      where: { userId: customer.userId, type: 'bonus' },
    });
    expect(bonus).toEqual([
      expect.objectContaining({
        points: 20,
        idempotencyKey: `bonus:charity_contribution:${first.contribution.id}`,
      }),
    ]);
    await setFlag('loyalty', false);
    const mine = await http()
      .get(`/v1/customer/charity/contributions/${first.contribution.id}`)
      .set('Authorization', as(customer))
      .expect(200);
    expect(mine.body).toMatchObject({ status: 'paid' });
    expect(await publicSacrifice(sacrifice.id)).toMatchObject({
      remainingShares: 5,
    });

    const list = await http()
      .get(`/v1/admin/charity/sacrifices/${sacrifice.id}/contributions`)
      .set('Authorization', as(admin))
      .expect(200);
    expect((list.body as { items: unknown[] }).items).toEqual([
      expect.objectContaining({
        id: first.contribution.id,
        customerName: 'سارة العلي',
        status: 'paid',
        onBehalfOf: 'والدي رحمه الله',
      }),
    ]);
  });

  it('never sells the last shares twice to concurrent buyers, and fills the batch', async () => {
    const sacrifice = await openSacrifice(3);
    for (let i = racers.length; i < 3; i += 1)
      racers.push(await journey.customer(`charity-racer-${i}`));
    const buyers = [customer, other, ...racers];
    const results = await Promise.all(
      buyers.map((user) => buy(sacrifice.id, 1, { user })),
    );
    const sold = results.filter((res) => res.status === 201);
    const refused = results.filter((res) => res.status === 409);
    expect(sold).toHaveLength(3);
    expect(refused).toHaveLength(2);
    for (const res of refused)
      expect(res.body).toMatchObject({
        code: 'CHARITY_SHARES_UNAVAILABLE',
        details: { remainingShares: 0 },
      });
    expect(await publicSacrifice(sacrifice.id)).toMatchObject({
      remainingShares: 0,
    });

    for (const res of sold)
      await capture((res.body as PurchaseBody).payment!.id).expect(200);
    expect(await publicSacrifice(sacrifice.id)).toMatchObject({
      status: 'full',
      remainingShares: 0,
    });
  });

  it('gives the shares of an unpaid hold back once it ends', async () => {
    const sacrifice = await openSacrifice(2);
    await buy(sacrifice.id, 2).expect(201);
    await buy(sacrifice.id, 1, { user: other }).expect(409);
    clock.advanceSeconds(16 * 60);
    expect(await publicSacrifice(sacrifice.id)).toMatchObject({
      remainingShares: 2,
    });
    await buy(sacrifice.id, 2).expect(201);
  });

  it('refuses what cannot be bought', async () => {
    const sacrifice = await openSacrifice();
    const cod = await buy(sacrifice.id, 1, { method: 'cod' }).expect(422);
    expect(cod.body).toMatchObject({ code: 'PAYMENT_METHOD_NOT_AVAILABLE' });
    const many = await buy(sacrifice.id, 8).expect(400);
    expect(many.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    await buy(randomUUID(), 1).expect(404);
    const self = await http()
      .post('/v1/customer/charity/contributions')
      .set('Authorization', as(customer))
      .set('Idempotency-Key', randomUUID())
      .send({
        sacrificeId: sacrifice.id,
        shares: 1,
        intention: 'self',
        onBehalfOf: 'someone',
        paymentMethod: 'mada',
      })
      .expect(400);
    expect(self.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    await http()
      .post('/v1/customer/charity/contributions')
      .send({})
      .expect(401);
  });

  it('keeps a contribution from other customers', async () => {
    const sacrifice = await openSacrifice();
    const mine = (await buy(sacrifice.id, 1).expect(201)).body as PurchaseBody;
    const res = await http()
      .get(`/v1/customer/charity/contributions/${mine.contribution.id}`)
      .set('Authorization', as(other))
      .expect(404);
    expect(res.body).toMatchObject({ code: 'NOT_FOUND' });
    const page = await http()
      .get('/v1/customer/charity/contributions')
      .set('Authorization', as(customer))
      .expect(200);
    expect(
      (page.body as { items: ContributionBody[] }).items.map(({ id }) => id),
    ).toContain(mine.contribution.id);
  });

  it('saves the rules, audited, and the next purchases follow the new cap', async () => {
    const rules = {
      autoOpenNext: false,
      nextAnimal: 'cow',
      nextTotalShares: 7,
      nextPriceHalalasPerShare: 90_000,
      maxSharesPerContribution: 2,
    };
    const saved = await http()
      .put('/v1/admin/charity/settings')
      .set('Authorization', as(admin))
      .send(rules)
      .expect(200);
    expect(saved.body).toEqual(rules);
    expect(
      await prisma.auditLog.count({
        where: { action: 'charity.settings.updated', actorId: admin.userId },
      }),
    ).toBe(1);
    const sacrifice = await openSacrifice();
    expect(sacrifice.maxSharesPerContribution).toBe(2);
    await buy(sacrifice.id, 3).expect(400);
  });

  it('reports the paid contributions of each Riyadh day, either side of midnight', async () => {
    type Report = { sharesSold: number; amountHalalas: number };
    const report = async (date: string) =>
      (
        await http()
          .get(`/v1/admin/charity/report?from=${date}&to=${date}`)
          .set('Authorization', as(admin))
          .expect(200)
      ).body as Report;
    const payShare = async (sacrificeId: string) => {
      const purchase = (await buy(sacrificeId, 1).expect(201))
        .body as PurchaseBody;
      await capture(purchase.payment!.id).expect(200);
    };
    // One share paid at 23:55 Riyadh (20:55 UTC) and one at 00:05 the next Riyadh day
    // (21:05 UTC, still the first day in UTC): each counts on its Riyadh day.
    const day = RiyadhCalendar.dateOf(clock.now());
    const next = RiyadhCalendar.addDays(day, 1);
    const offset = clock.now().getTime() - Date.now();
    const sacrifice = await openSacrifice(2);
    const before = [await report(day), await report(next)];
    try {
      clock.set(new Date(`${day}T23:55:00+03:00`));
      await payShare(sacrifice.id);
      clock.set(new Date(`${next}T00:05:00+03:00`));
      await payShare(sacrifice.id);
    } finally {
      clock.set(new Date(Date.now() + offset));
    }
    const after = [await report(day), await report(next)];

    expect(
      after.map((totals, i) => totals.sharesSold - before[i].sharesSold),
    ).toEqual([1, 1]);
    expect(
      after.map((totals, i) => totals.amountHalalas - before[i].amountHalalas),
    ).toEqual([120_000, 120_000]);
    await http()
      .get('/v1/admin/charity/report?from=2026-12-02&to=2026-12-01')
      .set('Authorization', as(admin))
      .expect(400);
  });

  it('executes a full batch with its proof, shows it to everyone and leaves one notification per contributor', async () => {
    const execute = (id: string, body: object, user: TestUser = admin) =>
      http()
        .post(`/v1/admin/charity/sacrifices/${id}/execute`)
        .set('Authorization', as(user))
        .send(body);
    const sacrifice = await openSacrifice(3);
    const purchases = [
      await buy(sacrifice.id, 1).expect(201),
      await buy(sacrifice.id, 1).expect(201),
      await buy(sacrifice.id, 1, { user: other }).expect(201),
    ].map((res) => res.body as PurchaseBody);
    const photo = await journey.uploadedFile(
      admin,
      'admin',
      'charity.proof',
      'png',
    );
    const video = await journey.uploadedFile(
      admin,
      'admin',
      'charity.proof',
      'mp4',
    );
    const today = RiyadhCalendar.dateOf(clock.now());
    const body = {
      proofMediaIds: [photo, video],
      slaughteredAt: today,
      distributionArea: { ar: 'حي النسيم، الرياض', en: 'Al Naseem, Riyadh' },
      familiesServed: 12,
    };

    const notFull = await execute(sacrifice.id, body).expect(409);
    expect(notFull.body).toMatchObject({ code: 'CHARITY_SACRIFICE_NOT_FULL' });
    for (const purchase of purchases)
      await capture(purchase.payment!.id).expect(200);

    await execute(sacrifice.id, body, customer).expect(403);
    const badFile = await execute(sacrifice.id, {
      ...body,
      proofMediaIds: [photo, randomUUID()],
    }).expect(400);
    expect(badFile.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'proofMediaIds', constraints: ['charityProof'] }],
    });

    const executed = await execute(sacrifice.id, body).expect(200);
    const expected = {
      status: 'executed',
      slaughteredAt: today,
      distributionArea: body.distributionArea,
      familiesServed: 12,
      proof: [
        { kind: 'photo', url: expect.any(String) as string },
        { kind: 'video', url: expect.any(String) as string },
      ],
    };
    expect(executed.body).toMatchObject(expected);
    expect(await publicSacrifice(sacrifice.id)).toMatchObject(expected);
    const mine = await http()
      .get(`/v1/customer/charity/contributions/${purchases[0].contribution.id}`)
      .set('Authorization', as(customer))
      .expect(200);
    expect(mine.body).toMatchObject({ sacrifice: expected });

    const facts = await prisma.outboxEvent.findMany({
      where: {
        topic: 'notifications.transactional',
        payload: { path: ['charitySacrificeId'], equals: sacrifice.id },
      },
    });
    expect(facts.map(({ payload }) => payload)).toEqual(
      expect.arrayContaining([
        {
          userId: customer.userId,
          charitySacrificeId: sacrifice.id,
          kind: 'charity_executed',
        },
        {
          userId: other.userId,
          charitySacrificeId: sacrifice.id,
          kind: 'charity_executed',
        },
      ]),
    );
    expect(facts).toHaveLength(2);
    expect(
      await prisma.auditLog.count({
        where: { action: 'charity.sacrifice.executed', entityId: sacrifice.id },
      }),
    ).toBe(1);

    const again = await execute(sacrifice.id, body).expect(409);
    expect(again.body).toMatchObject({
      code: 'CHARITY_SACRIFICE_ALREADY_EXECUTED',
    });
  });

  it('counts this month’s paid shares, executed batches and families served', async () => {
    type Stats = {
      month: string;
      sharesCount: number;
      sacrificesExecuted: number;
      familiesServed: number;
    };
    const stats = async () =>
      (await http().get('/v1/public/charity/stats').expect(200)).body as Stats;
    const before = await stats();
    expect(before.month).toBe(RiyadhCalendar.dateOf(clock.now()).slice(0, 7));
    const sacrifice = await openSacrifice(2);
    const purchase = (await buy(sacrifice.id, 2).expect(201))
      .body as PurchaseBody;
    await capture(purchase.payment!.id).expect(200);
    const proof = await journey.uploadedFile(
      admin,
      'admin',
      'charity.proof',
      'png',
    );
    await http()
      .post(`/v1/admin/charity/sacrifices/${sacrifice.id}/execute`)
      .set('Authorization', as(admin))
      .send({ proofMediaIds: [proof], familiesServed: 5 })
      .expect(200);
    expect(await stats()).toEqual({
      month: before.month,
      sharesCount: before.sharesCount + 2,
      sacrificesExecuted: before.sacrificesExecuted + 1,
      familiesServed: before.familiesServed + 5,
    });
  });

  it('keeps the admin routes from customers and anonymous callers', async () => {
    const forbidden = await http()
      .get('/v1/admin/charity/sacrifices')
      .set('Authorization', as(customer))
      .expect(403);
    expect(forbidden.body).toMatchObject({ code: 'FORBIDDEN' });
    await http().get('/v1/admin/charity/settings').expect(401);
  });

  it('pays a contribution from the wallet in full only, behind the wallet flag', async () => {
    const sacrifice = await openSacrifice(3);
    // The admin wallet routes need the flag too.
    await setFlag('wallet', true);
    await http()
      .post(`/v1/admin/customers/${other.userId}/wallet/adjustments`)
      .set('Authorization', as(admin))
      .set('Idempotency-Key', randomUUID())
      .send({ type: 'credit', amountHalalas: 200_000, reason: 'رصيد تجربة' })
      .expect(201);
    const balance = async () =>
      (
        (
          await http()
            .get('/v1/customer/wallet')
            .set('Authorization', as(other))
            .expect(200)
        ).body as { balanceHalalas: number }
      ).balanceHalalas;
    const countOf = () =>
      prisma.charityContribution.count({
        where: { userId: other.userId, sacrificeId: sacrifice.id },
      });

    await setFlag('wallet', false);
    const off = await buy(sacrifice.id, 1, {
      user: other,
      method: 'wallet',
    }).expect(422);
    expect(off.body).toMatchObject({ code: 'PAYMENT_METHOD_NOT_AVAILABLE' });
    await setFlag('wallet', true);

    // 2 shares are 240,000 (the rules above cap a contribution at 2): no split
    // with a card, no overdraft, nothing held.
    const short = await buy(sacrifice.id, 2, {
      user: other,
      method: 'wallet',
    }).expect(409);
    expect(short.body).toMatchObject({
      code: 'WALLET_INSUFFICIENT',
      details: { balanceHalalas: 200_000 },
    });
    expect(await countOf()).toBe(0);
    expect(await publicSacrifice(sacrifice.id)).toMatchObject({
      remainingShares: 3,
    });

    const key = randomUUID();
    const paid = (
      await buy(sacrifice.id, 1, { user: other, method: 'wallet', key }).expect(
        201,
      )
    ).body as PurchaseBody;
    expect(paid.payment).toBeNull();
    expect(paid.contribution).toMatchObject({
      status: 'paid',
      shares: 1,
      amountHalalas: 120_000,
      sacrifice: { remainingShares: 2 },
    });
    const again = (
      await buy(sacrifice.id, 1, { user: other, method: 'wallet', key }).expect(
        201,
      )
    ).body as PurchaseBody;
    expect(again.contribution.id).toBe(paid.contribution.id);
    expect(await balance()).toBe(80_000);
    expect(
      await prisma.walletTransaction.findMany({
        where: { wallet: { userId: other.userId }, kind: 'charity_payment' },
        select: { amountHalalas: true, referenceId: true },
      }),
    ).toEqual([{ amountHalalas: -120_000, referenceId: paid.contribution.id }]);
    // Paid at once: no hold to end, so the shares stay sold.
    clock.advanceSeconds(16 * 60);
    expect(await publicSacrifice(sacrifice.id)).toMatchObject({
      remainingShares: 2,
    });
  });

  it('brings a web customer back to the localized result page after paying through the fake provider', async () => {
    const sacrifice = await openSacrifice(4);
    const key = randomUUID();
    const created = (
      await buy(sacrifice.id, 1, {
        key,
        channel: 'web',
        locale: 'en',
      }).expect(201)
    ).body as PurchaseBody;
    const expectedReturn = `${config.publicBaseUrl}/v1/webhooks/payments/fake/return/charity/${created.contribution.id}/web/en`;
    expect(created.payment?.nextAction?.returnUrl).toBe(expectedReturn);
    expect(
      (await prisma.payment.findUnique({ where: { id: created.payment!.id } }))
        ?.webLocale,
    ).toBe('en');

    // Retrying the same key on another channel is rejected.
    await buy(sacrifice.id, 1, { key, channel: 'app' })
      .expect(422)
      .expect(({ body }) => {
        expect(body).toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
      });

    // Returning before payment changes nothing: still pending_payment.
    const returnPath = new URL(expectedReturn).pathname;
    await http()
      .get(`${returnPath}?status=paid&next=https://evil.example`)
      .expect(303)
      .expect(
        'Location',
        `https://shop.example/en/charity/result?contributionId=${created.contribution.id}`,
      );
    expect(
      (
        await prisma.charityContribution.findUnique({
          where: { id: created.contribution.id },
        })
      )?.status,
    ).toBe('pending_payment');

    // Pay through the fake provider's hosted page, follow the return URL (GET & POST), and verify paid.
    const sessionPath = new URL(created.payment!.nextAction!.redirectUrl)
      .pathname;
    const page = await http().get(sessionPath).expect(200);
    expect(page.text).toContain(`${created.payment!.id}/approve`);
    await http()
      .post(`${sessionPath}/approve`)
      .expect(303)
      .expect('Location', expectedReturn);
    await http()
      .get(`${returnPath}?status=failed&redirect=https://evil.example`)
      .expect(303)
      .expect(
        'Location',
        `https://shop.example/en/charity/result?contributionId=${created.contribution.id}`,
      );
    await http()
      .post(returnPath)
      .send({ status: 'failed' })
      .expect(303)
      .expect(
        'Location',
        `https://shop.example/en/charity/result?contributionId=${created.contribution.id}`,
      );

    const mine = await http()
      .get(`/v1/customer/charity/contributions/${created.contribution.id}`)
      .set('Authorization', as(customer))
      .expect(200);
    expect(mine.body).toMatchObject({ status: 'paid' });

    // Unknown locale falls back to Arabic; invalid UUID is rejected.
    await http()
      .get(
        `/v1/webhooks/payments/fake/return/charity/${created.contribution.id}/web/fr`,
      )
      .expect(303)
      .expect(
        'Location',
        `https://shop.example/ar/charity/result?contributionId=${created.contribution.id}`,
      );
    await http()
      .get('/v1/webhooks/payments/fake/return/charity/not-a-uuid/web/en')
      .expect(400)
      .expect(({ body }) => {
        expect(body).toMatchObject({ code: 'VALIDATION_FAILED' });
      });
    await http()
      .post('/v1/webhooks/payments/fake/return/charity/not-a-uuid/web/en')
      .expect(400)
      .expect(({ body }) => {
        expect(body).toMatchObject({ code: 'VALIDATION_FAILED' });
      });

    // Missing WEB_PUBLIC_BASE_URL refuses web checkout and return with SERVICE_UNAVAILABLE.
    const savedWebBaseUrl = config.webBaseUrl;
    config.webBaseUrl = undefined;
    try {
      await buy(sacrifice.id, 1, { channel: 'web', locale: 'ar' })
        .expect(503)
        .expect(({ body }) => {
          expect(body).toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
        });
      await http()
        .get(returnPath)
        .expect(503)
        .expect(({ body }) => {
          expect(body).toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
        });
    } finally {
      config.webBaseUrl = savedWebBaseUrl;
    }
  });
});
