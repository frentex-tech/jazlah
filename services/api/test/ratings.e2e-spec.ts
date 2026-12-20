import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { OrderStatus } from '@infra/database/generated/prisma/client';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { RatingRequestsService } from '@modules/ratings';
import { CatalogJourney } from './support/catalog-journey';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type ReviewPage = {
  summary: { ratingAvg: number | null; ratingCount: number };
  items: {
    id: string;
    stars: number;
    comment: string | null;
    authorName: string;
  }[];
  nextCursor: string | null;
};

const HOUR_MS = 3_600_000;

/**
 * Ratings end to end (RAT-API-1): the `ratings` flag, rating a received order once (the
 * `rating` loyalty bonus, `deliveryStars` dropped for pickup), RATING_ORDER_NOT_RECEIVED
 * and RATING_ALREADY_EXISTS, a store's and a product's reviews with their average, the
 * admin hiding a comment (withheld publicly, stars still counted, audited) and showing it
 * again, and the rating request sweep 2 hours after delivery. Writes the `ratings` and
 * `loyalty` flags on the shared settings row: serial phase.
 */
describe('Ratings (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let catalog: CatalogJourney;
  let admin: TestUser;
  let customer: TestUser;
  let other: TestUser;
  let vendorId: string;
  let productId: string;
  let savedFeatures: unknown = {};
  const tag = randomUUID().slice(0, 8);
  let counter = 0;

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
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings?.features ?? {};
    await setFlag('ratings', true);
    await setFlag('loyalty', true);
    const vendor = await journey.approvedVendor('ratings');
    admin = vendor.admin;
    vendorId = vendor.vendorId;
    productId = await catalog.published(
      vendor.owner,
      admin,
      await catalog.options(admin),
    );
    customer = await journey.customer('ratings');
    other = await journey.customer('ratings-other');
  });

  afterAll(async () => {
    if (app === undefined) return;
    const ratings = await prisma.rating.findMany({
      where: { vendorId },
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: ratings.map((row) => row.id) } },
    });
    await prisma.rating.deleteMany({ where: { vendorId } });
    await prisma.outboxEvent.deleteMany({
      where: { payload: { path: ['userId'], equals: customer?.userId } },
    });
    await prisma.pointsTransaction.deleteMany({
      where: { userId: customer?.userId },
    });
    await prisma.pointsAccount.deleteMany({
      where: { userId: customer?.userId },
    });
    await prisma.order.deleteMany({ where: { vendorId } });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await catalog.cleanUp();
    await journey.cleanUp();
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const setFlag = (flag: 'ratings' | 'loyalty', on: boolean) =>
    prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = jsonb_set("features", ${`{${flag}}`}::text[], ${on ? 'true' : 'false'}::jsonb)
      WHERE "singleton"`;

  /** Saves a pickup order of the customer, holding the product, whose status is `status`. */
  async function order(
    status: OrderStatus,
    user: TestUser = customer,
  ): Promise<string> {
    counter += 1;
    const saved = await prisma.order.create({
      data: {
        number: `JZ-E2E-${tag}-${counter}`,
        userId: user.userId,
        vendorId,
        status,
        orderType: 'ready_meat',
        fulfilmentMethod: 'pickup',
        fulfilmentDate: new Date('2026-12-05T00:00:00Z'),
        paymentMethod: 'mada',
        subtotalHalalas: 100_000n,
        vatHalalas: 0n,
        totalHalalas: 100_000n,
        deliveryFeeHalalas: 0,
        commissionBasisPoints: 1250,
        customerName: 'محمد العتيبي',
        customerPhone: user.phone,
        vendorSnapshot: {
          name: { ar: 'متجر', en: 'Store' },
          phone: null,
          location: null,
          city: null,
        },
        pickupSnapshot: {
          name: { ar: 'متجر', en: 'Store' },
          address: null,
          location: null,
          phone: null,
          hours: null,
        },
        items: {
          create: [
            {
              position: 0,
              productId,
              sizeId: randomUUID(),
              quantity: 1,
              unitPriceHalalas: 100_000,
              totalHalalas: 100_000n,
              snapshot: {
                name: { ar: 'نعيمي', en: 'Naimi' },
                size: { id: randomUUID(), approxWeightGrams: 1000, tag: null },
                cutting: null,
                exclusions: [],
              },
            },
          ],
        },
        history: {
          create: [
            { toStatus: 'new', actorType: 'customer' },
            { fromStatus: 'new', toStatus: status, actorType: 'vendor' },
          ],
        },
      },
    });
    return saved.id;
  }

  const rate = (orderId: string, body: object, user: TestUser = customer) =>
    http()
      .post(`/v1/customer/orders/${orderId}/rating`)
      .set('Authorization', as(user))
      .send(body);

  it('refuses every route while the ratings flag is off', async () => {
    const orderId = await order('collected');
    await setFlag('ratings', false);
    try {
      for (const res of [
        await rate(orderId, { orderStars: 5, vendorStars: 5 }),
        await http().get(`/v1/public/vendors/${vendorId}/reviews`),
        await http().get('/v1/admin/ratings').set('Authorization', as(admin)),
      ]) {
        expect(res.status).toBe(404);
        expect((res.body as { code: string }).code).toBe('FEATURE_DISABLED');
      }
    } finally {
      await setFlag('ratings', true);
    }
    expect(await prisma.rating.count({ where: { orderId } })).toBe(0);
  });

  it('rates a received order once, with the bonus, and refuses one not received or not the customer’s', async () => {
    const preparing = await order('preparing');
    const refused = await rate(preparing, {
      orderStars: 5,
      vendorStars: 5,
    }).expect(409);
    expect(refused.body).toMatchObject({
      code: 'RATING_ORDER_NOT_RECEIVED',
      details: { status: 'preparing' },
    });
    const theirs = await order('collected', other);
    await rate(theirs, { orderStars: 5, vendorStars: 5 }).expect(404);
    const orderId = await order('collected');
    await rate(orderId, { orderStars: 6, vendorStars: 5 }).expect(400);
    await http()
      .get(`/v1/customer/orders/${orderId}/rating`)
      .set('Authorization', as(customer))
      .expect(404);

    const created = await rate(orderId, {
      orderStars: 4,
      vendorStars: 5,
      deliveryStars: 3,
      comment: '  اللحم طازج  ',
    }).expect(201);
    const rating = created.body as { id: string };
    expect(created.body).toMatchObject({
      orderId,
      orderStars: 4,
      vendorStars: 5,
      // A pickup order has no delivery to rate.
      deliveryStars: null,
      comment: 'اللحم طازج',
    });
    const again = await rate(orderId, { orderStars: 1, vendorStars: 1 }).expect(
      409,
    );
    expect((again.body as { code: string }).code).toBe('RATING_ALREADY_EXISTS');
    expect(
      (
        await http()
          .get(`/v1/customer/orders/${orderId}/rating`)
          .set('Authorization', as(customer))
          .expect(200)
      ).body,
    ).toMatchObject({ id: rating.id, orderStars: 4 });
    expect(
      await prisma.pointsTransaction.findMany({
        where: { userId: customer.userId, type: 'bonus' },
        select: { idempotencyKey: true },
      }),
    ).toEqual([{ idempotencyKey: `bonus:rating:${rating.id}` }]);
    expect(
      await prisma.ratingProduct.findMany({
        where: { ratingId: rating.id },
        select: { productId: true },
      }),
    ).toEqual([{ productId }]);
  });

  it('shows the reviews with their average; a hidden comment is withheld but its stars still count', async () => {
    const orderId = await order('delivered');
    const rating = (
      await rate(orderId, {
        orderStars: 2,
        vendorStars: 2,
        comment: 'كلام مسيء',
      }).expect(201)
    ).body as { id: string };

    const store = async () =>
      (await http().get(`/v1/public/vendors/${vendorId}/reviews`).expect(200))
        .body as ReviewPage;
    // The earlier test's rating (store 5) and this one (store 2).
    expect((await store()).summary).toEqual({ ratingAvg: 3.5, ratingCount: 2 });
    expect((await store()).items[0]).toMatchObject({
      id: rating.id,
      stars: 2,
      comment: 'كلام مسيء',
      authorName: 'محمد',
    });
    const product = (
      await http().get(`/v1/public/products/${productId}/reviews`).expect(200)
    ).body as ReviewPage;
    expect(product.summary).toEqual({ ratingAvg: 3, ratingCount: 2 });
    expect(
      (await http().get(`/v1/public/products/${productId}`).expect(200)).body,
    ).toMatchObject({ ratingAvg: 3, ratingCount: 2 });
    // The counters on the store header and the product card agree with the reviews.
    expect(
      (await http().get(`/v1/public/vendors/${vendorId}`).expect(200)).body,
    ).toMatchObject({ ratingAvg: 3.5, ratingCount: 2 });
    const cards = (
      await http()
        .get(`/v1/admin/products?vendorId=${vendorId}`)
        .set('Authorization', as(admin))
        .expect(200)
    ).body as {
      items: { id: string; ratingAvg: number; ratingCount: number }[];
    };
    expect(cards.items.find((item) => item.id === productId)).toMatchObject({
      ratingAvg: 3,
      ratingCount: 2,
    });
    await setFlag('ratings', false);
    try {
      expect(
        (await http().get(`/v1/public/vendors/${vendorId}`).expect(200)).body,
      ).toMatchObject({ ratingAvg: null, ratingCount: null });
    } finally {
      await setFlag('ratings', true);
    }

    const low = (
      await http()
        .get(`/v1/admin/ratings?vendorId=${vendorId}&maxStars=2`)
        .set('Authorization', as(admin))
        .expect(200)
    ).body as { items: { id: string }[] };
    expect(low.items.map((item) => item.id)).toEqual([rating.id]);
    await http()
      .post(`/v1/admin/ratings/${rating.id}/hide`)
      .set('Authorization', as(customer))
      .send({ reason: 'x' })
      .expect(403);
    await http()
      .post(`/v1/admin/ratings/${rating.id}/hide`)
      .set('Authorization', as(admin))
      .send({ reason: '   ' })
      .expect(400);
    const hidden = await http()
      .post(`/v1/admin/ratings/${rating.id}/hide`)
      .set('Authorization', as(admin))
      .send({ reason: 'ألفاظ غير لائقة' })
      .expect(200);
    expect(hidden.body).toMatchObject({
      isHidden: true,
      hiddenReason: 'ألفاظ غير لائقة',
      comment: 'كلام مسيء',
    });
    // Hiding again changes nothing and writes no second entry.
    await http()
      .post(`/v1/admin/ratings/${rating.id}/hide`)
      .set('Authorization', as(admin))
      .send({ reason: 'مرة ثانية' })
      .expect(200);
    expect((await store()).summary).toEqual({ ratingAvg: 3.5, ratingCount: 2 });
    expect((await store()).items[0]).toMatchObject({
      id: rating.id,
      comment: null,
    });
    expect(
      await prisma.auditLog.count({
        where: { entityId: rating.id, action: 'ratings.rating.hidden' },
      }),
    ).toBe(1);
    expect(
      (
        await http()
          .get(`/v1/admin/ratings?vendorId=${vendorId}&hidden=true`)
          .set('Authorization', as(admin))
          .expect(200)
      ).body,
    ).toMatchObject({ items: [{ id: rating.id }] });

    await http()
      .post(`/v1/admin/ratings/${rating.id}/unhide`)
      .set('Authorization', as(admin))
      .expect(200);
    expect((await store()).items[0]).toMatchObject({ comment: 'كلام مسيء' });
    await http()
      .post(`/v1/admin/ratings/${randomUUID()}/unhide`)
      .set('Authorization', as(admin))
      .expect(404);
  });

  it('asks for a rating 2 hours after delivery, never for a rated order or twice', async () => {
    const unrated = await order('delivered');
    const rated = await prisma.rating.findFirst({ where: { vendorId } });
    if (rated === null) throw new Error('the earlier tests rate an order');
    const entry = (orderId: string, hoursAgo: number) =>
      prisma.outboxEvent.create({
        data: {
          sourceKey: `rating-request:e2e-${randomUUID()}`,
          topic: 'ratings.rating-request',
          payload: { userId: customer.userId, orderId },
          createdAt: new Date(Date.now() - hoursAgo * HOUR_MS),
        },
      });
    const due = await entry(unrated, 3);
    const done = await entry(rated.orderId, 3);
    const early = await entry(unrated, 1);
    const sweep = app.get(RatingRequestsService);
    await sweep.sendDue();
    await sweep.sendDue();

    const sent = await prisma.outboxEvent.findMany({
      where: {
        topic: 'notifications.transactional',
        payload: { path: ['kind'], equals: 'rating_request' },
        AND: { payload: { path: ['userId'], equals: customer.userId } },
      },
      select: { payload: true },
    });
    expect(sent.map((row) => row.payload)).toEqual([
      { userId: customer.userId, orderId: unrated, kind: 'rating_request' },
    ]);
    const states = await prisma.outboxEvent.findMany({
      where: { id: { in: [due.id, done.id, early.id] } },
      select: { id: true, processedAt: true },
    });
    const processed = (id: string) =>
      states.find((row) => row.id === id)?.processedAt !== null;
    expect([
      processed(due.id),
      processed(done.id),
      processed(early.id),
    ]).toEqual([true, true, false]);
  });
});
