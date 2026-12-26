import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { ExpireFeedBuyRequestsUseCase } from '@modules/feed/application/expire-feed-buy-requests.use-case';
import { ExpireFeedListingsUseCase } from '@modules/feed/application/expire-feed-listings.use-case';
import { NotifyExpiringFeedListingsUseCase } from '@modules/feed/application/notify-expiring-feed-listings.use-case';
import { MaterializeNotificationUseCase } from '@modules/notifications/application/materialize-notification.use-case';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

const HOUR_MS = 3_600_000;

/**
 * The feed jobs end to end (FED-API-1, feed.md §7 and §12): the expiry job writes
 * `expired` and sends one `feed_listing_expired` (inbox route `feed_listing`), expires
 * open buy requests, and the expiring-soon push goes once per `expiresAt`, again after a
 * renew. The use cases are called directly (no queue worker runs in e2e). Writes the
 * `feed` flag (restored afterwards), so it runs in the serial phase; it deletes its
 * users (their listings, requests and inbox rows cascade) and outbox facts.
 */
describe('Feed jobs (e2e)', () => {
  const clock = new TestClock();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let seller: TestUser;
  let buyer: TestUser;
  let typeId: string;
  let savedFeatures: unknown;

  const http = () => request(app.getHttpServer());
  const setFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object('feed'::text, ${on}::boolean)
    WHERE "singleton"`;
  const notices = (listingId: string, kind: string) =>
    prisma.outboxEvent.findMany({
      where: {
        topic: 'notifications.transactional',
        AND: [
          { payload: { path: ['feedListingId'], equals: listingId } },
          { payload: { path: ['kind'], equals: kind } },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });
  const listing = (expiresAt: Date, status: 'active' | 'paused' = 'active') =>
    prisma.feedListing.create({
      data: {
        sellerId: seller.userId,
        typeId,
        title: 'برسيم حجازي درجة أولى',
        quantity: 200,
        unit: 'bale',
        unitWeightKg: 25,
        priceHalalasPerUnit: 2_500,
        city: 'الرياض',
        latitude: 24.7,
        longitude: 46.7,
        deliveryAvailable: true,
        status,
        expiresAt,
      },
    });

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    app = await createHttpApp({
      overrides: [
        { provide: CLOCK, useValue: clock },
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: new FakeStorageProvider() },
      ],
    });
    prisma = app.get(PrismaService);
    journey = new VendorJourney(app, sms, new FakeStorageProvider());
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings?.features ?? {};
    await setFlag(true);
    typeId = (
      await prisma.feedType.findUniqueOrThrow({ where: { code: 'alfalfa' } })
    ).id;
    seller = await journey.customer('feed-jobs-seller');
    buyer = await journey.customer('feed-jobs-buyer');
    // An approved seller, as the admin's approve (#150) leaves one.
    await prisma.user.update({
      where: { id: seller.userId },
      data: { isFeedSeller: true },
    });
    await prisma.feedSellerApplication.create({
      data: {
        userId: seller.userId,
        businessName: 'مؤسسة الأعلاف',
        city: 'الرياض',
        status: 'approved',
        decidedAt: new Date(),
      },
    });
  });

  afterEach(() => clock.set(new Date()));

  afterAll(async () => {
    if (app === undefined) return;
    for (const user of [seller, buyer].filter((u) => u !== undefined))
      await prisma.outboxEvent.deleteMany({
        where: {
          topic: 'notifications.transactional',
          payload: { path: ['userId'], equals: user.userId },
        },
      });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await journey.cleanUp();
    await app.close();
  });

  it('expires listings past expiresAt and sends one feed_listing_expired, for active ones only', async () => {
    const past = new Date(clock.now().getTime() - 1_000);
    const active = await listing(past);
    const paused = await listing(past, 'paused');
    const live = await listing(new Date(clock.now().getTime() + 24 * HOUR_MS));
    const expire = app.get(ExpireFeedListingsUseCase);
    await expire.execute();
    await expire.execute();
    const rows = await prisma.feedListing.findMany({
      where: { id: { in: [active.id, paused.id, live.id] } },
      select: { id: true, status: true },
    });
    expect(Object.fromEntries(rows.map((r) => [r.id, r.status]))).toEqual({
      [active.id]: 'expired',
      [paused.id]: 'expired',
      [live.id]: 'active',
    });
    const sent = await notices(active.id, 'feed_listing_expired');
    expect(sent).toHaveLength(1);
    const [event] = sent;
    if (event === undefined) throw new Error('Missing notice');
    expect(event.sourceKey).toBe(
      `feed-listing-expired:${active.id}:${past.toISOString()}`,
    );
    expect(await notices(paused.id, 'feed_listing_expired')).toHaveLength(0);

    await app.get(MaterializeNotificationUseCase).execute(event.id);
    const inbox = await http()
      .get('/v1/customer/notifications')
      .set('Authorization', `Bearer ${seller.accessToken}`)
      .expect(200);
    expect(
      (
        inbox.body as {
          items: { type: string; titleAr: string; data: object }[];
        }
      ).items.find((item) => item.type === 'feed_listing_expired'),
    ).toMatchObject({
      titleAr: 'انتهى إعلانك',
      data: { route: 'feed_listing', id: active.id },
    });
  });

  it('expires open buy requests past expiresAt', async () => {
    const past = await prisma.feedBuyRequest.create({
      data: {
        requesterId: buyer.userId,
        typeId,
        quantity: 5,
        unit: 'ton',
        city: 'الرياض',
        expiresAt: new Date(clock.now().getTime() - 1_000),
      },
    });
    await app.get(ExpireFeedBuyRequestsUseCase).execute();
    expect(
      (
        await prisma.feedBuyRequest.findUniqueOrThrow({
          where: { id: past.id },
        })
      ).status,
    ).toBe('expired');
  });

  it('sends the expiring-soon push once, and again after a renew', async () => {
    const expiresAt = new Date(clock.now().getTime() + 24 * HOUR_MS);
    const soon = await listing(expiresAt);
    const notify = app.get(NotifyExpiringFeedListingsUseCase);
    await notify.execute();
    await notify.execute();
    expect(await notices(soon.id, 'feed_listing_expiring')).toHaveLength(1);
    expect(
      (await prisma.feedListing.findUniqueOrThrow({ where: { id: soon.id } }))
        .expiringNoticeFor,
    ).toEqual(expiresAt);

    const renewed = await http()
      .post(`/v1/customer/feed/my/listings/${soon.id}/renew`)
      .set('Authorization', `Bearer ${seller.accessToken}`)
      .expect(200);
    const renewedAt = new Date(
      (renewed.body as { expiresAt: string }).expiresAt,
    );
    expect(renewedAt.getTime()).toBeGreaterThan(expiresAt.getTime());
    // A day before the renewed listing ends, the job warns again.
    clock.set(new Date(renewedAt.getTime() - 24 * HOUR_MS));
    await notify.execute();
    await notify.execute();
    const sent = await notices(soon.id, 'feed_listing_expiring');
    expect(sent.map((event) => event.sourceKey)).toEqual([
      `feed-listing-expiring:${soon.id}:${expiresAt.toISOString()}`,
      `feed-listing-expiring:${soon.id}:${renewedAt.toISOString()}`,
    ]);
  });

  it('sends no push while the feed flag is off, and still expires', async () => {
    await setFlag(false);
    try {
      const past = new Date(clock.now().getTime() - 1_000);
      const off = await listing(past);
      await app.get(ExpireFeedListingsUseCase).execute();
      expect(
        (await prisma.feedListing.findUniqueOrThrow({ where: { id: off.id } }))
          .status,
      ).toBe('expired');
      expect(await notices(off.id, 'feed_listing_expired')).toHaveLength(0);
    } finally {
      await setFlag(true);
    }
  });
});
