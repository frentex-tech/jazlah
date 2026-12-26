import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { ExpireFeedListingsUseCase } from '@modules/feed/application/expire-feed-listings.use-case';
import { NotifyExpiringFeedListingsUseCase } from '@modules/feed/application/notify-expiring-feed-listings.use-case';
import { UsersService } from '@modules/users';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Listing = {
  id: string;
  type: { id: string; code: string };
  title: string;
  quantity: number;
  unit: string;
  unitWeightKg: number | null;
  priceHalalasPerUnit: number;
  pricePerKgHalalas: number | null;
  city: string;
  location: { latitude: number; longitude: number };
  distanceKm: number | null;
  images: { mediaId: string; url: string }[];
  status: string;
  expiresAt: string;
  seller: {
    id: string;
    name: string | null;
    sellerSince: string | null;
    phone?: string | null;
  };
  createdAt: string;
};
type MyListing = Listing & {
  viewsCount: number;
  conversationsCount: number;
  allowedActions: string[];
  removedReasonCode: string | null;
  removedNote: string | null;
};
type Detail = Listing & {
  isMine: boolean;
  canChat: boolean;
  blockedByMe: boolean;
  blockedMe: boolean;
};
type Page<T> = { items: T[]; nextCursor: string | null; totalCount?: number };
type Settings = {
  listingDays: number;
  expiringSoonHours: number;
  buyRequestDays: number;
  maxActiveListings: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

/**
 * Feed listings end to end (FED-API-1, contract docs/contracts/v11-part4/feed.md §2.2,
 * §3.2–3.4, §4.1, §4.2, §4.4, §7, §12): the owner's listings and actions (each answer
 * equals the next GET), idempotent posting, the seller check, ownership, the limit,
 * public browse (filters, the four sorts, cursors, `totalCount`, D-5 rounding), expiry
 * on read and by the job, the signed-in detail (phone, `isMine`, `canChat`), a disabled
 * seller (O-6), `conversationsCount` through chat, and the expiring-soon push. Writes the
 * `feed` and `chat` flags (operations settings) and the feed settings singleton, all
 * restored, so it runs in the serial phase; each listing uses the suite's own city, and
 * the suite deletes its listings, conversations, applications, types and outbox facts.
 */
describe('Feed listings (e2e)', () => {
  const clock = new TestClock();
  const city = `مدينة ${randomUUID().slice(0, 8)}`;
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let seller: TestUser;
  let otherSeller: TestUser;
  let buyer: TestUser;
  let alfalfaId: string;
  const typeIds: string[] = [];
  const users: TestUser[] = [];
  let savedFlag = false;
  let savedChat = false;
  let savedSettings: Settings | null = null;

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const setFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object('feed'::text, ${on}::boolean)
    WHERE "singleton"`;
  const setChat = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object('chat'::text, ${on}::boolean)
    WHERE "singleton"`;
  const setSettings = (changes: Partial<Settings>) =>
    prisma.feedSettings.update({ where: { singleton: true }, data: changes });

  const customer = async (label: string): Promise<TestUser> => {
    const user = await journey.customer(label);
    users.push(user);
    return user;
  };
  /** An approved seller, as #150's approve leaves one: the application and `is_feed_seller`. */
  const approvedSeller = async (label: string): Promise<TestUser> => {
    const user = await customer(label);
    await prisma.feedSellerApplication.create({
      data: {
        userId: user.userId,
        businessName: `مؤسسة ${label}`,
        city: 'الخرج',
        status: 'approved',
        decidedAt: clock.now(),
      },
    });
    await app.get(UsersService).markFeedSeller(user.userId);
    return user;
  };
  const image = (user: TestUser) =>
    journey.uploadedFile(user, 'customer', 'feed.listing-image', 'png');
  const body = async (
    user: TestUser,
    overrides: Record<string, unknown> = {},
  ) => ({
    typeId: alfalfaId,
    title: 'برسيم حجازي درجة أولى',
    description: 'برسيم نظيف محصود هذا الأسبوع.',
    quantity: 120,
    minOrderQuantity: 10,
    unit: 'bale',
    unitWeightKg: 20,
    priceHalalasPerUnit: 3800,
    city,
    location: { latitude: 24.1556, longitude: 47.3346 },
    imageMediaIds: [await image(user)],
    deliveryAvailable: true,
    deliveryNotes: 'داخل الخرج والرياض',
    ...overrides,
  });
  const post = (user: TestUser, payload: object, key: string = randomUUID()) =>
    http()
      .post('/v1/customer/feed/my/listings')
      .set('Authorization', as(user))
      .set('Idempotency-Key', key)
      .send(payload);
  const posted = async (
    user: TestUser = seller,
    overrides: Record<string, unknown> = {},
  ): Promise<MyListing> =>
    (await post(user, await body(user, overrides)).expect(201))
      .body as MyListing;
  const mine = async (id: string, user: TestUser = seller) =>
    (
      await http()
        .get(`/v1/customer/feed/my/listings/${id}`)
        .set('Authorization', as(user))
        .expect(200)
    ).body as MyListing;
  const act = (id: string, action: string, user: TestUser = seller) =>
    action === 'delete'
      ? http()
          .delete(`/v1/customer/feed/my/listings/${id}`)
          .set('Authorization', as(user))
      : http()
          .post(`/v1/customer/feed/my/listings/${id}/${action}`)
          .set('Authorization', as(user));
  const browse = async (query: Record<string, string | number> = {}) =>
    (
      await http()
        .get('/v1/public/feed/listings')
        .query({ city, ...query })
        .expect(200)
    ).body as Page<Listing>;
  const expireInDb = (id: string) =>
    prisma.feedListing.update({
      where: { id },
      data: { expiresAt: new Date(clock.now().getTime() - 1_000) },
    });
  const notices = (listingId: string, kind: string) =>
    prisma.outboxEvent.count({
      where: {
        topic: 'notifications.transactional',
        AND: [
          { payload: { path: ['feedListingId'], equals: listingId } },
          { payload: { path: ['kind'], equals: kind } },
        ],
      },
    });
  /** `at` lies within the 5 s before `expectedMs` (the clock moved on since the call). */
  const expectAbout = (at: string, expectedMs: number) => {
    const ms = new Date(at).getTime();
    expect(ms).toBeLessThanOrEqual(expectedMs);
    expect(ms).toBeGreaterThan(expectedMs - 5_000);
  };
  const codeOf = (res: request.Response) => (res.body as { code: string }).code;

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: CLOCK, useValue: clock },
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
      ],
    });
    prisma = app.get(PrismaService);
    journey = new VendorJourney(app, sms, storage);
    const operations = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    const features = operations?.features;
    savedFlag =
      typeof features === 'object' &&
      features !== null &&
      !Array.isArray(features) &&
      features.feed === true;
    savedChat =
      typeof features === 'object' &&
      features !== null &&
      !Array.isArray(features) &&
      features.chat === true;
    savedSettings = await prisma.feedSettings.findFirst({
      where: { singleton: true },
      select: {
        listingDays: true,
        expiringSoonHours: true,
        buyRequestDays: true,
        maxActiveListings: true,
      },
    });
    const alfalfa = await prisma.feedType.findFirst({
      where: { code: 'alfalfa' },
    });
    if (alfalfa === null) throw new Error('The seeded alfalfa type is missing');
    alfalfaId = alfalfa.id;
    await setFlag(true);
    seller = await approvedSeller('feed-seller');
    otherSeller = await approvedSeller('feed-other-seller');
    buyer = await customer('feed-buyer');
  });

  afterEach(async () => {
    if (savedSettings !== null) await setSettings(savedSettings);
    await setFlag(true);
  });

  afterAll(async () => {
    if (app === undefined) return;
    try {
      const userIds = users.map((user) => user.userId);
      const listings = await prisma.feedListing.findMany({
        where: { sellerId: { in: userIds } },
        select: { id: true },
      });
      const listingIds = listings.map((listing) => listing.id);
      // Conversations restrict deleting their users.
      const theirs = {
        OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }],
      };
      await prisma.chatMessage.deleteMany({ where: { conversation: theirs } });
      await prisma.conversation.deleteMany({ where: theirs });
      await prisma.notification.deleteMany({
        where: { feedListingId: { in: listingIds } },
      });
      await prisma.outboxEvent.deleteMany({
        where: {
          OR: listingIds.map((id) => ({
            payload: { path: ['feedListingId'], equals: id },
          })),
        },
      });
      await prisma.feedListing.deleteMany({
        where: { id: { in: listingIds } },
      });
      await prisma.feedSellerApplication.deleteMany({
        where: { userId: { in: userIds } },
      });
      await prisma.feedType.deleteMany({ where: { id: { in: typeIds } } });
      await prisma.user.updateMany({
        where: { id: { in: userIds } },
        data: { disabledAt: null },
      });
      if (savedSettings !== null) await setSettings(savedSettings);
      await setFlag(savedFlag);
      await setChat(savedChat);
      await journey.cleanUp();
    } finally {
      await app.close();
    }
  });

  describe('access', () => {
    it('answers FEATURE_DISABLED on every listing route while the flag is off', async () => {
      const id = randomUUID();
      await setFlag(false);
      for (const res of [
        await post(seller, {}),
        await http()
          .get('/v1/customer/feed/my/listings')
          .set('Authorization', as(seller)),
        await http()
          .get(`/v1/customer/feed/my/listings/${id}`)
          .set('Authorization', as(seller)),
        await http()
          .patch(`/v1/customer/feed/my/listings/${id}`)
          .set('Authorization', as(seller))
          .send({}),
        await act(id, 'pause'),
        await act(id, 'resume'),
        await act(id, 'renew'),
        await act(id, 'delete'),
        await http()
          .get(`/v1/customer/feed/listings/${id}`)
          .set('Authorization', as(buyer)),
        await http().get('/v1/public/feed/listings'),
        await http().get(`/v1/public/feed/listings/${id}`),
      ]) {
        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({
          code: 'FEATURE_DISABLED',
          details: { feature: 'feed' },
        });
      }
    });

    it('answers a guest 401 on the customer routes', async () => {
      const id = randomUUID();
      for (const res of [
        await http().post('/v1/customer/feed/my/listings').send({}),
        await http().get('/v1/customer/feed/my/listings'),
        await http().post(`/v1/customer/feed/my/listings/${id}/renew`),
        await http().get(`/v1/customer/feed/listings/${id}`),
      ]) {
        expect(res.status).toBe(401);
        expect(codeOf(res)).toBe('UNAUTHORIZED');
      }
    });

    it('refuses a customer who is not a seller on post, list and renew; after approval posting works', async () => {
      const later = await customer('feed-later-seller');
      const listing = await posted();

      for (const res of [
        await post(later, await body(later)),
        await http()
          .get('/v1/customer/feed/my/listings')
          .set('Authorization', as(later)),
        await act(listing.id, 'renew', later),
      ]) {
        expect(res.status).toBe(403);
        expect(codeOf(res)).toBe('FEED_SELLER_REQUIRED');
      }

      await prisma.feedSellerApplication.create({
        data: {
          userId: later.userId,
          businessName: 'مؤسسة لاحقة',
          city: 'الخرج',
          status: 'approved',
          decidedAt: clock.now(),
        },
      });
      await app.get(UsersService).markFeedSeller(later.userId);
      await post(later, await body(later)).expect(201);
    });

    it("answers NOT_FOUND for another seller's listing on every owner route", async () => {
      const listing = await posted();

      for (const res of [
        await http()
          .get(`/v1/customer/feed/my/listings/${listing.id}`)
          .set('Authorization', as(otherSeller)),
        await http()
          .patch(`/v1/customer/feed/my/listings/${listing.id}`)
          .set('Authorization', as(otherSeller))
          .send({ quantity: 5 }),
        await act(listing.id, 'pause', otherSeller),
        await act(listing.id, 'resume', otherSeller),
        await act(listing.id, 'renew', otherSeller),
        await act(listing.id, 'delete', otherSeller),
      ]) {
        expect(res.status).toBe(404);
        expect(codeOf(res)).toBe('NOT_FOUND');
      }
      expect((await mine(listing.id)).status).toBe('active');
    });

    it('answers a disabled customer ACCOUNT_DISABLED', async () => {
      const disabled = await approvedSeller('feed-disabled');
      await prisma.user.update({
        where: { id: disabled.userId },
        data: { disabledAt: clock.now() },
      });

      const res = await http()
        .get('/v1/customer/feed/my/listings')
        .set('Authorization', as(disabled));

      expect(res.status).toBe(403);
      expect(codeOf(res)).toBe('ACCOUNT_DISABLED');
    });
  });

  describe('posting', () => {
    it('posts an active listing that equals the next GET', async () => {
      const listing = await posted();

      expect(listing).toMatchObject({
        status: 'active',
        unit: 'bale',
        unitWeightKg: 20,
        pricePerKgHalalas: 190,
        location: { latitude: 24.1556, longitude: 47.3346 },
        distanceKm: null,
        viewsCount: 0,
        conversationsCount: 0,
        allowedActions: ['edit', 'pause', 'renew', 'delete'],
        removedReasonCode: null,
        seller: { id: seller.userId, name: 'مؤسسة feed-seller' },
      });
      // TestClock runs on, so the end is 30 days after a moment during the call.
      expectAbout(listing.expiresAt, clock.now().getTime() + 30 * DAY_MS);
      expect(listing.images).toHaveLength(1);
      expect(await mine(listing.id)).toEqual(listing);
    });

    it('answers a repeat with the same key and body 200 with the first listing, and another body IDEMPOTENCY_KEY_REUSED', async () => {
      const key = randomUUID();
      const payload = await body(seller);

      const first = await post(seller, payload, key).expect(201);
      const again = await post(seller, payload, key).expect(200);
      const other = await post(seller, { ...payload, quantity: 7 }, key);

      expect((again.body as MyListing).id).toBe((first.body as MyListing).id);
      expect(other.status).toBe(422);
      expect(codeOf(other)).toBe('IDEMPOTENCY_KEY_REUSED');
      expect(
        await prisma.feedListing.count({
          where: { id: (first.body as MyListing).id },
        }),
      ).toBe(1);
    });

    it('refuses a missing or malformed Idempotency-Key on the header', async () => {
      const payload = await body(seller);
      for (const res of [
        await http()
          .post('/v1/customer/feed/my/listings')
          .set('Authorization', as(seller))
          .send(payload),
        await post(seller, payload, 'not-a-uuid'),
      ]) {
        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({
          code: 'VALIDATION_FAILED',
          details: [{ field: 'Idempotency-Key' }],
        });
      }
    });

    it.each([
      ['a weight on ton', { unit: 'ton' }, 'unitWeightKg'],
      [
        'a minimum over the quantity',
        { minOrderQuantity: 500 },
        'minOrderQuantity',
      ],
      ['notes without delivery', { deliveryAvailable: false }, 'deliveryNotes'],
      [
        'a point outside Saudi Arabia',
        { location: { latitude: 40, longitude: 47 } },
        'location',
      ],
      ['no photo', { imageMediaIds: [] }, 'imageMediaIds'],
      ['an unknown type', { typeId: randomUUID() }, 'typeId'],
      ['a short title', { title: 'بر' }, 'title'],
    ])('refuses %s with VALIDATION_FAILED', async (_label, change, field) => {
      const res = await post(seller, await body(seller, change));

      expect(res.status).toBe(400);
      expect(codeOf(res)).toBe('VALIDATION_FAILED');
      expect(JSON.stringify(res.body)).toContain(`"${field}`);
    });

    it('refuses a hidden type with FEED_TYPE_HIDDEN', async () => {
      const hidden = await prisma.feedType.create({
        data: {
          code: `e2e-${randomUUID().slice(0, 8)}`,
          nameAr: 'نوع مخفي',
          nameEn: 'Hidden type',
          sortOrder: 901,
          isHidden: true,
        },
      });
      typeIds.push(hidden.id);

      const res = await post(seller, await body(seller, { typeId: hidden.id }));

      expect(res.status).toBe(422);
      expect(res.body).toMatchObject({
        code: 'FEED_TYPE_HIDDEN',
        details: { typeId: hidden.id },
      });
    });

    it("refuses another user's photo and one already in a listing with MEDIA_NOT_FOUND", async () => {
      const theirs = await image(otherSeller);
      const listing = await posted();

      for (const mediaId of [theirs, listing.images[0]?.mediaId]) {
        const res = await post(
          seller,
          await body(seller, { imageMediaIds: [mediaId] }),
        );
        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({
          code: 'MEDIA_NOT_FOUND',
          details: { mediaId },
        });
      }
    });

    it('refuses a listing over maxActiveListings with FEED_LISTING_LIMIT', async () => {
      const limited = await approvedSeller('feed-limited');
      await setSettings({ maxActiveListings: 1 });
      await posted(limited);

      const res = await post(limited, await body(limited));

      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({
        code: 'FEED_LISTING_LIMIT',
        details: { max: 1 },
      });
    });
  });

  describe('editing and actions', () => {
    it('edits a listing; the answer equals the next GET and expiresAt stays', async () => {
      const listing = await posted();
      const photo = await image(seller);

      const res = await http()
        .patch(`/v1/customer/feed/my/listings/${listing.id}`)
        .set('Authorization', as(seller))
        .send({ title: 'برسيم معدّل', unit: 'ton', imageMediaIds: [photo] })
        .expect(200);
      const edited = res.body as MyListing;

      expect(edited).toMatchObject({
        title: 'برسيم معدّل',
        unit: 'ton',
        unitWeightKg: null,
        pricePerKgHalalas: 4,
        expiresAt: listing.expiresAt,
        images: [{ mediaId: photo }],
      });
      expect(await mine(listing.id)).toEqual(edited);
    });

    it('clears the optional fields sent as an explicit null and keeps the ones left out', async () => {
      const listing = await posted();

      const res = await http()
        .patch(`/v1/customer/feed/my/listings/${listing.id}`)
        .set('Authorization', as(seller))
        .send({
          description: null,
          minOrderQuantity: null,
          unitWeightKg: null,
          deliveryNotes: null,
        })
        .expect(200);
      const edited = res.body as MyListing;

      expect(edited).toMatchObject({
        description: null,
        minOrderQuantity: null,
        unitWeightKg: null,
        deliveryNotes: null,
        title: listing.title,
        deliveryAvailable: true,
      });
      expect(await mine(listing.id)).toEqual(edited);
    });

    it('pauses, resumes, renews and deletes; each answer equals the next GET; repeats are no-ops', async () => {
      const listing = await posted();

      const paused = (await act(listing.id, 'pause').expect(200))
        .body as MyListing;
      expect(paused).toMatchObject({
        status: 'paused',
        allowedActions: ['edit', 'resume', 'renew', 'delete'],
      });
      expect(await mine(listing.id)).toEqual(paused);
      expect((await act(listing.id, 'pause').expect(200)).body).toEqual(paused);

      const resumed = (await act(listing.id, 'resume').expect(200))
        .body as MyListing;
      expect(resumed.status).toBe('active');
      expect(await mine(listing.id)).toEqual(resumed);

      clock.set(new Date(clock.now().getTime() + HOUR_MS));
      const renewed = (await act(listing.id, 'renew').expect(200))
        .body as MyListing;
      expectAbout(renewed.expiresAt, clock.now().getTime() + 30 * DAY_MS);
      expect(renewed.createdAt).toBe(listing.createdAt);
      expect(await mine(listing.id)).toEqual(renewed);

      const deleted = (await act(listing.id, 'delete').expect(200))
        .body as MyListing;
      expect(deleted).toMatchObject({ status: 'deleted', allowedActions: [] });
      expect(await mine(listing.id)).toEqual(deleted);
      expect((await act(listing.id, 'delete').expect(200)).body).toEqual(
        deleted,
      );

      const refused = await act(listing.id, 'renew');
      expect(refused.status).toBe(409);
      expect(refused.body).toMatchObject({
        code: 'FEED_LISTING_ACTION_NOT_ALLOWED',
        details: { status: 'deleted', action: 'renew' },
      });
    });

    it('renews an expired listing to active within the limit; pause is refused on it', async () => {
      const listing = await posted();
      await expireInDb(listing.id);

      expect((await mine(listing.id)).status).toBe('expired');
      const pause = await act(listing.id, 'pause');
      expect(pause.status).toBe(409);
      expect(pause.body).toMatchObject({
        details: { status: 'expired', action: 'pause' },
      });

      const renewed = (await act(listing.id, 'renew').expect(200))
        .body as MyListing;
      expect(renewed.status).toBe('active');
    });

    it('checks the limit on resume', async () => {
      const limited = await approvedSeller('feed-limited-resume');
      const first = await posted(limited);
      await act(first.id, 'pause', limited).expect(200);
      await posted(limited);
      // Paused listings count too: two live now, and the limit drops to one.
      await setSettings({ maxActiveListings: 1 });

      const res = await act(first.id, 'resume', limited);

      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({
        code: 'FEED_LISTING_LIMIT',
        details: { max: 1 },
      });
    });

    it('lets a banned seller read their listings and the removal reason, and pause (#998)', async () => {
      const banned = await approvedSeller('feed-banned-seller');
      const removed = await posted(banned);
      const live = await posted(banned);
      await prisma.feedListing.update({
        where: { id: removed.id },
        data: {
          status: 'removed',
          removedAt: clock.now(),
          removedReasonCode: 'misleading',
        },
      });
      await prisma.user.update({
        where: { id: banned.userId },
        data: {
          feedBanned: true,
          feedBannedAt: new Date(),
          feedBanReason: 'e2e',
        },
      });
      try {
        const me = (
          await http()
            .get('/v1/customer/feed/me')
            .set('Authorization', as(banned))
            .expect(200)
        ).body as { sellerStatus: string; isSeller: boolean };
        expect(me).toMatchObject({ sellerStatus: 'banned', isSeller: true });
        const removedTab = (
          await http()
            .get('/v1/customer/feed/my/listings')
            .query({ status: 'removed' })
            .set('Authorization', as(banned))
            .expect(200)
        ).body as Page<MyListing>;
        expect(removedTab.items.map((item) => item.id)).toEqual([removed.id]);
        expect(await mine(removed.id, banned)).toMatchObject({
          status: 'removed',
          removedReasonCode: 'misleading',
        });
        // Only what a banned seller may still do (#1006).
        expect((await mine(live.id, banned)).allowedActions).toEqual([
          'pause',
          'delete',
        ]);
        await act(live.id, 'pause', banned).expect(200);
        expect((await mine(live.id, banned)).allowedActions).toEqual([
          'delete',
        ]);
        await act(live.id, 'resume', banned).expect(403);
      } finally {
        await prisma.user.update({
          where: { id: banned.userId },
          data: { feedBanned: false, feedBannedAt: null, feedBanReason: null },
        });
      }
    });

    it('lists my listings by tab, deleted ones left out', async () => {
      const tabs = await approvedSeller('feed-tabs');
      const live = await posted(tabs);
      const lapsed = await posted(tabs);
      const gone = await posted(tabs);
      await expireInDb(lapsed.id);
      await act(gone.id, 'delete', tabs).expect(200);
      const list = async (status?: string) =>
        (
          (
            await http()
              .get('/v1/customer/feed/my/listings')
              .query(status === undefined ? {} : { status })
              .set('Authorization', as(tabs))
              .expect(200)
          ).body as Page<MyListing>
        ).items.map((item) => item.id);

      expect(await list()).toEqual([lapsed.id, live.id]);
      expect(await list('expired')).toEqual([lapsed.id]);
      expect(await list('active')).toEqual([live.id]);
    });
  });

  describe('browse and detail', () => {
    it('sorts nearest with distanceKm ascending, rounds the public location, and counts every match', async () => {
      const browser = await approvedSeller('feed-browse');
      const far = await posted(browser, {
        location: { latitude: 25.2, longitude: 46.7 },
      });
      const near = await posted(browser, {
        location: { latitude: 24.7136, longitude: 46.6753 },
      });
      const middle = await posted(browser, {
        location: { latitude: 24.9, longitude: 46.7 },
      });

      const page = await browse({
        sort: 'nearest',
        near: '24.7136,46.6753',
        limit: 50,
      });

      const ids = page.items.map((item) => item.id);
      for (const id of [near.id, middle.id, far.id]) expect(ids).toContain(id);
      const distances = page.items.map((item) => item.distanceKm ?? -1);
      expect(distances).toEqual([...distances].sort((a, b) => a - b));
      const nearItem = page.items.find((item) => item.id === near.id);
      expect(nearItem?.location).toEqual({ latitude: 24.71, longitude: 46.68 });
      // Measured from the rounded point it shows (D-5), not its exact one.
      expect(nearItem?.distanceKm).toBe(0.6);
      const atRounded = await browse({
        sort: 'nearest',
        near: '24.71,46.68',
        limit: 50,
      });
      expect(
        atRounded.items.find((item) => item.id === near.id)?.distanceKm,
      ).toBe(0);
      const detail = await http()
        .get(`/v1/public/feed/listings/${near.id}`)
        .query({ near: '24.7136,46.6753' })
        .expect(200);
      expect((detail.body as Listing).distanceKm).toBe(0.6);
      expect(nearItem?.seller.phone).toBeUndefined();
      expect(page.totalCount).toBe(page.items.length);
    });

    it('signed in, leaves out the listings of a seller the caller blocked; the public list keeps them (#998)', async () => {
      const blocked = await approvedSeller('feed-blocked-seller');
      const listing = await posted(blocked);
      const viewer = await customer('feed-blocker');
      await prisma.userBlock.create({
        data: { blockerId: viewer.userId, blockedId: blocked.userId },
      });
      try {
        const signedIn = async (who: TestUser) =>
          (
            await http()
              .get('/v1/customer/feed/listings')
              .set('Authorization', as(who))
              .query({ city, limit: 50 })
              .expect(200)
          ).body as Page<Listing>;

        const mineHidden = await signedIn(viewer);
        expect(mineHidden.items.map((item) => item.id)).not.toContain(
          listing.id,
        );
        const shown = await browse({ limit: 50 });
        expect(shown.items.map((item) => item.id)).toContain(listing.id);
        expect(mineHidden.totalCount).toBe((shown.totalCount ?? 0) - 1);
        // The block is one-way: the blocked seller still sees the blocker's posts.
        const others = await signedIn(blocked);
        expect(others.totalCount).toBe(shown.totalCount);
        await http().get('/v1/customer/feed/listings').expect(401);
      } finally {
        await prisma.userBlock.deleteMany({
          where: { blockerId: viewer.userId },
        });
      }
    });

    it('pages with its cursor and refuses it with another sort or filter', async () => {
      const pager = await approvedSeller('feed-pager');
      await posted(pager, { priceHalalasPerUnit: 1000 });
      await posted(pager, { priceHalalasPerUnit: 2000 });

      const first = await browse({ sort: 'price_asc', limit: 1 });
      expect(first.nextCursor).not.toBeNull();
      const cursor = first.nextCursor ?? '';
      const second = await browse({ sort: 'price_asc', limit: 1, cursor });
      expect(second.items[0]?.id).not.toBe(first.items[0]?.id);
      expect(second.totalCount).toBe(first.totalCount);

      for (const query of [
        { sort: 'price_desc', limit: 1, cursor },
        { sort: 'price_asc', limit: 1, cursor, priceMin: 1 },
      ]) {
        const res = await http()
          .get('/v1/public/feed/listings')
          .query({ city, ...query });
        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({
          code: 'VALIDATION_FAILED',
          details: [{ field: 'cursor' }],
        });
      }
    });

    it.each([
      [{ sort: 'nearest' }, 'near'],
      [{ priceMin: 5, priceMax: 4 }, 'priceMax'],
      [{ near: '40,46' }, 'near'],
    ])('refuses %j on %s', async (query, field) => {
      const res = await http().get('/v1/public/feed/listings').query(query);

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field }],
      });
    });

    it('drops a listing past expiresAt from browse at once; its detail is expired; the job writes it and sends one push', async () => {
      const listing = await posted();
      await expireInDb(listing.id);

      const ids = (await browse({ limit: 50 })).items.map((item) => item.id);
      expect(ids).not.toContain(listing.id);
      const detail = await http().get(`/v1/public/feed/listings/${listing.id}`);
      expect(detail.status).toBe(404);
      expect(detail.body).toMatchObject({
        code: 'FEED_LISTING_NOT_FOUND',
        details: { reason: 'expired' },
      });

      await app.get(ExpireFeedListingsUseCase).execute();
      await app.get(ExpireFeedListingsUseCase).execute();

      expect(
        (await prisma.feedListing.findUnique({ where: { id: listing.id } }))
          ?.status,
      ).toBe('expired');
      expect(await notices(listing.id, 'feed_listing_expired')).toBe(1);
    });

    it.each([
      ['paused', 'pause'],
      ['deleted', 'delete'],
    ])(
      'answers the public detail of a %s listing with its reason',
      async (reason, action) => {
        const listing = await posted();
        await act(listing.id, action).expect(200);

        const res = await http().get(`/v1/public/feed/listings/${listing.id}`);

        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({
          code: 'FEED_LISTING_NOT_FOUND',
          details: { reason },
        });
      },
    );

    it('answers an unknown id with reason null', async () => {
      const res = await http().get(`/v1/public/feed/listings/${randomUUID()}`);

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ details: { reason: null } });
    });

    it('gives a signed-in buyer the phone and canChat, the owner isMine in any status, and counts only others', async () => {
      const listing = await posted();

      const forBuyer = (
        await http()
          .get(`/v1/customer/feed/listings/${listing.id}`)
          .query({ near: '24.16,47.33' })
          .set('Authorization', as(buyer))
          .expect(200)
      ).body as Detail;
      expect(forBuyer).toMatchObject({
        isMine: false,
        canChat: true,
        blockedByMe: false,
        blockedMe: false,
        distanceKm: 0,
        seller: { id: seller.userId, phone: seller.phone },
      });
      const publicView = (
        await http().get(`/v1/public/feed/listings/${listing.id}`).expect(200)
      ).body as Listing;
      expect(publicView.seller).not.toHaveProperty('phone');

      await act(listing.id, 'pause').expect(200);
      const forOwner = (
        await http()
          .get(`/v1/customer/feed/listings/${listing.id}`)
          .set('Authorization', as(seller))
          .expect(200)
      ).body as Detail;
      expect(forOwner).toMatchObject({
        isMine: true,
        canChat: false,
        status: 'paused',
      });
      const forOtherNow = await http()
        .get(`/v1/customer/feed/listings/${listing.id}`)
        .set('Authorization', as(buyer));
      expect(forOtherNow.status).toBe(404);
      expect(forOtherNow.body).toMatchObject({ details: { reason: 'paused' } });

      // Views are counted best-effort after the answer: wait for both to land.
      let views = 0;
      for (let attempt = 0; attempt < 50 && views < 2; attempt += 1) {
        views = (await mine(listing.id)).viewsCount;
        if (views < 2) await new Promise((resolve) => setTimeout(resolve, 20));
      }
      expect(views).toBe(2);
    });

    it('gives a viewer banned from the feed the detail without canChat (#993)', async () => {
      const listing = await posted();
      await prisma.user.update({
        where: { id: buyer.userId },
        data: {
          feedBanned: true,
          feedBannedAt: new Date(),
          feedBanReason: 'e2e',
        },
      });
      try {
        const banned = (
          await http()
            .get(`/v1/customer/feed/listings/${listing.id}`)
            .set('Authorization', as(buyer))
            .expect(200)
        ).body as Detail;
        expect(banned).toMatchObject({ isMine: false, canChat: false });
      } finally {
        await prisma.user.update({
          where: { id: buyer.userId },
          data: { feedBanned: false, feedBannedAt: null, feedBanReason: null },
        });
      }
    });

    it('counts a conversation in conversationsCount once the buyer has sent a message', async () => {
      const listing = await posted();
      await setChat(true);
      const opened = (
        await http()
          .post('/v1/customer/conversations')
          .set('Authorization', as(buyer))
          .send({ contextType: 'feed_listing', contextId: listing.id })
          .expect(200)
      ).body as { id: string };
      expect((await mine(listing.id)).conversationsCount).toBe(0);

      await http()
        .post(`/v1/customer/conversations/${opened.id}/messages`)
        .set('Authorization', as(buyer))
        .send({ clientMessageId: randomUUID(), type: 'text', body: 'متوفر؟' })
        .expect(200);

      expect((await mine(listing.id)).conversationsCount).toBe(1);
    });

    it("drops a disabled seller's listings from browse and answers their detail with reason null", async () => {
      const gone = await approvedSeller('feed-gone-seller');
      const listing = await posted(gone);
      expect((await browse({ limit: 50 })).items.map((i) => i.id)).toContain(
        listing.id,
      );
      await prisma.user.update({
        where: { id: gone.userId },
        data: { disabledAt: clock.now() },
      });

      const page = await browse({ limit: 50 });
      expect(page.items.map((i) => i.id)).not.toContain(listing.id);
      for (const res of [
        await http().get(`/v1/public/feed/listings/${listing.id}`),
        await http()
          .get(`/v1/customer/feed/listings/${listing.id}`)
          .set('Authorization', as(buyer)),
      ]) {
        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({
          code: 'FEED_LISTING_NOT_FOUND',
          details: { reason: null },
        });
      }
    });
  });

  describe('expiring-soon push', () => {
    it('is sent once, and again after a renew', async () => {
      const listing = await posted();
      const notify = () => app.get(NotifyExpiringFeedListingsUseCase).execute();
      await prisma.feedListing.update({
        where: { id: listing.id },
        data: { expiresAt: new Date(clock.now().getTime() + 47 * HOUR_MS) },
      });

      await notify();
      await notify();
      expect(await notices(listing.id, 'feed_listing_expiring')).toBe(1);

      await act(listing.id, 'renew').expect(200);
      clock.set(new Date(clock.now().getTime() + 29 * DAY_MS));
      await notify();
      expect(await notices(listing.id, 'feed_listing_expiring')).toBe(2);
    });
  });
});
