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
import { UsersService } from '@modules/users';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Application = {
  id: string;
  businessName: string;
  crNumber: string | null;
  city: string;
  types: { id: string; code: string; name: { ar: string; en: string } }[];
  documentMediaId: string | null;
  notes: string | null;
  status: string;
  rejectionReasonCode: string | null;
  rejectionNote: string | null;
  createdAt: string;
  decidedAt: string | null;
};
type Me = {
  sellerStatus: string;
  application: Application | null;
  listingCounts: Record<string, number>;
  maxActiveListings: number;
};
type AdminType = {
  id: string;
  code: string;
  name: { ar: string; en: string };
  sortOrder: number;
  isHidden: boolean;
  activeListingsCount: number;
};
type Settings = {
  listingDays: number;
  expiringSoonHours: number;
  buyRequestDays: number;
  maxActiveListings: number;
};
type ListingOverrides = {
  status?: 'active' | 'paused' | 'removed';
  expiresAt?: Date;
  city?: string;
  typeId?: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Feed sellers end to end (FED-API-1, contract docs/contracts/v11-part4/feed.md §4.1,
 * §4.3, §4.7, §5, §6): the `feed` flag, seller applications (idempotent while pending),
 * `GET /customer/feed/me` with expiry on read, the public types and cities, the admin
 * types and settings with their audit. Writes the `feed` flag (operations settings) and
 * the feed settings singleton, both restored, so it runs in the serial phase; it deletes
 * its applications, listings, types and audit rows.
 */
describe('Feed sellers (e2e)', () => {
  const clock = new TestClock();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  let alfalfaId: string;
  const typeIds: string[] = [];
  const users: TestUser[] = [];
  let savedFlag = false;
  let savedSettings: Settings | null = null;

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const setFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object('feed'::text, ${on}::boolean)
    WHERE "singleton"`;

  const customer = async (label: string): Promise<TestUser> => {
    const user = await journey.customer(label);
    users.push(user);
    return user;
  };
  const me = async (user: TestUser): Promise<Me> =>
    (
      await http()
        .get('/v1/customer/feed/me')
        .set('Authorization', as(user))
        .expect(200)
    ).body as Me;
  const apply = (user: TestUser, overrides: Record<string, unknown> = {}) =>
    http()
      .post('/v1/customer/feed/seller-applications')
      .set('Authorization', as(user))
      .send({
        businessName: 'مؤسسة الواحة للأعلاف',
        crNumber: '1010123456',
        city: 'الخرج',
        typeIds: [alfalfaId],
        notes: null,
        ...overrides,
      });
  const document = (user: TestUser) =>
    journey.uploadedFile(user, 'customer', 'feed.seller-document', 'png');
  /** A new type of the suite, made hidden when asked; removed after the suite. */
  const newType = async (isHidden = false): Promise<AdminType> => {
    const created = (
      await http()
        .post('/v1/admin/feed/types')
        .set('Authorization', as(admin))
        .send({
          code: `e2e-${randomUUID().slice(0, 8)}`,
          name: { ar: 'نوع تجريبي', en: 'Test type' },
          sortOrder: 900,
        })
        .expect(201)
    ).body as AdminType;
    typeIds.push(created.id);
    if (!isHidden) return created;
    return (
      await http()
        .patch(`/v1/admin/feed/types/${created.id}`)
        .set('Authorization', as(admin))
        .send({ isHidden: true })
        .expect(200)
    ).body as AdminType;
  };
  /** A listing written straight to the table (the listings routes are another suite's). */
  const listing = (sellerId: string, overrides: ListingOverrides = {}) =>
    prisma.feedListing.create({
      data: {
        sellerId,
        typeId: overrides.typeId ?? alfalfaId,
        title: 'برسيم حجازي درجة أولى',
        quantity: 120,
        unit: 'bale',
        unitWeightKg: 20,
        priceHalalasPerUnit: 3_800,
        city: overrides.city ?? 'الخرج',
        latitude: 24.1556,
        longitude: 47.3346,
        deliveryAvailable: false,
        status: overrides.status ?? 'active',
        ...(overrides.status === 'removed'
          ? { removedReasonCode: 'duplicate' as const, removedAt: clock.now() }
          : {}),
        expiresAt:
          overrides.expiresAt ?? new Date(clock.now().getTime() + 30 * DAY_MS),
      },
    });
  const past = () => new Date(clock.now().getTime() - 1_000);
  /** Approves the user as #150's approve does: the application and `is_feed_seller`. */
  const approve = async (user: TestUser, applicationId: string) => {
    await prisma.feedSellerApplication.update({
      where: { id: applicationId },
      data: {
        status: 'approved',
        decidedAt: clock.now(),
        decidedBy: admin.userId,
      },
    });
    await app.get(UsersService).markFeedSeller(user.userId);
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
    admin = await journey.admin();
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
  });

  afterAll(async () => {
    if (app === undefined) return;
    try {
      const userIds = users.map((user) => user.userId);
      await prisma.feedListing.deleteMany({
        where: {
          OR: [{ sellerId: { in: userIds } }, { typeId: { in: typeIds } }],
        },
      });
      await prisma.feedSellerApplication.deleteMany({
        where: { userId: { in: userIds } },
      });
      await prisma.feedType.deleteMany({ where: { id: { in: typeIds } } });
      await prisma.auditLog.deleteMany({
        where: { action: { startsWith: 'feed.' }, actorId: admin.userId },
      });
      if (savedSettings !== null)
        await prisma.feedSettings.update({
          where: { singleton: true },
          data: savedSettings,
        });
      await setFlag(savedFlag);
      await journey.cleanUp();
    } finally {
      await app.close();
    }
  });

  describe('the feed flag', () => {
    afterEach(() => setFlag(true));

    it('answers FEATURE_DISABLED on every customer and public route while off; the admin routes stay open', async () => {
      const user = await customer('feed-flag');
      await setFlag(false);
      for (const res of [
        await http().get('/v1/customer/feed/me').set('Authorization', as(user)),
        await http()
          .post('/v1/customer/feed/seller-applications')
          .set('Authorization', as(user))
          .send({}),
        await http().get('/v1/public/feed/types'),
        await http().get('/v1/public/feed/cities'),
      ]) {
        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({
          code: 'FEATURE_DISABLED',
          details: { feature: 'feed' },
        });
      }
      await http()
        .get('/v1/admin/feed/types')
        .set('Authorization', as(admin))
        .expect(200);
      await http()
        .get('/v1/admin/feed/settings')
        .set('Authorization', as(admin))
        .expect(200);
    });
  });

  describe('signing in', () => {
    it('answers 401 to a guest on the customer routes', async () => {
      expect(codeOf(await http().get('/v1/customer/feed/me').expect(401))).toBe(
        'UNAUTHORIZED',
      );
      await http()
        .post('/v1/customer/feed/seller-applications')
        .send({})
        .expect(401);
    });

    it('answers ACCOUNT_DISABLED to a deactivated customer', async () => {
      const user = await customer('feed-disabled');
      await prisma.user.update({
        where: { id: user.userId },
        data: { disabledAt: clock.now(), disabledReason: 'e2e' },
      });
      const res = await http()
        .get('/v1/customer/feed/me')
        .set('Authorization', as(user))
        .expect(403);
      expect(codeOf(res)).toBe('ACCOUNT_DISABLED');
    });
  });

  describe('seller applications', () => {
    it('is none before applying, then pending; a double apply gives one application', async () => {
      const user = await customer('feed-apply');
      expect(await me(user)).toEqual({
        sellerStatus: 'none',
        isSeller: false,
        feedBanned: false,
        application: null,
        listingCounts: { active: 0, paused: 0, expired: 0, removed: 0 },
        maxActiveListings: expect.any(Number) as unknown,
      });
      const mediaId = await document(user);
      const first = (
        await apply(user, { documentMediaId: mediaId }).expect(201)
      ).body as Application;
      expect(first).toMatchObject({
        businessName: 'مؤسسة الواحة للأعلاف',
        crNumber: '1010123456',
        city: 'الخرج',
        types: [
          {
            id: alfalfaId,
            code: 'alfalfa',
            name: { ar: 'برسيم', en: 'Alfalfa' },
          },
        ],
        documentMediaId: mediaId,
        notes: null,
        status: 'pending',
        rejectionReasonCode: null,
        rejectionNote: null,
        decidedAt: null,
      });
      const again = (
        await apply(user, { city: 'حائل', documentMediaId: null }).expect(200)
      ).body as Application;
      expect(again).toEqual(first);
      expect(
        await prisma.feedSellerApplication.count({
          where: { userId: user.userId },
        }),
      ).toBe(1);
      const status = await me(user);
      expect(status.sellerStatus).toBe('pending');
      expect(status.application).toEqual(first);
    });

    it('gives one application for two applies at once', async () => {
      const user = await customer('feed-race');
      const answers = await Promise.all([apply(user), apply(user)]);
      expect(answers.map((res) => res.status).sort()).toEqual([200, 201]);
      expect(
        await prisma.feedSellerApplication.count({
          where: { userId: user.userId },
        }),
      ).toBe(1);
    });

    it('shows a rejection with its reason, then takes a new application', async () => {
      const user = await customer('feed-rejected');
      const first = (await apply(user).expect(201)).body as Application;
      await prisma.feedSellerApplication.update({
        where: { id: first.id },
        data: {
          status: 'rejected',
          rejectionReasonCode: 'invalid_registration',
          rejectionNote: 'رقم السجل لا يطابق اسم النشاط',
          decidedAt: clock.now(),
          decidedBy: admin.userId,
        },
      });
      const rejected = await me(user);
      expect(rejected.sellerStatus).toBe('rejected');
      expect(rejected.application).toMatchObject({
        id: first.id,
        status: 'rejected',
        rejectionReasonCode: 'invalid_registration',
        rejectionNote: 'رقم السجل لا يطابق اسم النشاط',
      });
      const second = (await apply(user, { crNumber: null }).expect(201))
        .body as Application;
      expect(second.id).not.toBe(first.id);
      expect(second.crNumber).toBeNull();
      expect((await me(user)).application).toEqual(second);
    });

    it('refuses an approved seller with FEED_ALREADY_SELLER', async () => {
      const user = await customer('feed-already');
      const application = (await apply(user).expect(201)).body as Application;
      await approve(user, application.id);
      expect(codeOf(await apply(user).expect(409))).toBe('FEED_ALREADY_SELLER');
    });

    it('refuses a hidden type with its id, and an unknown type as invalid', async () => {
      const user = await customer('feed-types');
      const hidden = await newType(true);
      const res = await apply(user, {
        typeIds: [alfalfaId, hidden.id],
      }).expect(422);
      expect(res.body).toMatchObject({
        code: 'FEED_TYPE_HIDDEN',
        details: { typeId: hidden.id },
      });
      const unknown = await apply(user, { typeIds: [randomUUID()] }).expect(
        400,
      );
      expect(unknown.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'typeIds', constraints: ['isFeedType'] }],
      });
      expect(
        await prisma.feedSellerApplication.count({
          where: { userId: user.userId },
        }),
      ).toBe(0);
    });

    it.each([
      ['no types', () => ({ typeIds: [] }), 'typeIds'],
      [
        'eleven types',
        () => ({ typeIds: Array.from({ length: 11 }, () => randomUUID()) }),
        'typeIds',
      ],
      [
        'a repeated type',
        () => ({ typeIds: [alfalfaId, alfalfaId] }),
        'typeIds',
      ],
      ['a short business name', () => ({ businessName: 'م' }), 'businessName'],
      [
        'a CR number that is not 10 digits',
        () => ({ crNumber: '12345' }),
        'crNumber',
      ],
      ['a long city', () => ({ city: 'م'.repeat(51) }), 'city'],
      ['a long note', () => ({ notes: 'م'.repeat(501) }), 'notes'],
      [
        'a document id that is not a UUID',
        () => ({ documentMediaId: 'x' }),
        'documentMediaId',
      ],
    ])('answers VALIDATION_FAILED for %s', async (_, body, field) => {
      const user = await customer('feed-invalid');
      const res = await apply(user, body()).expect(400);
      expect(res.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [expect.objectContaining({ field }) as unknown],
      });
    });

    it('refuses a document of another user or purpose as MEDIA_NOT_FOUND, and an unconfirmed one as MEDIA_NOT_READY', async () => {
      const user = await customer('feed-doc');
      const other = await customer('feed-doc-other');
      const othersDocument = await document(other);
      const listingImage = await journey.uploadedFile(
        user,
        'customer',
        'feed.listing-image',
        'png',
      );
      for (const mediaId of [othersDocument, listingImage, randomUUID()]) {
        const res = await apply(user, { documentMediaId: mediaId }).expect(404);
        expect(res.body).toMatchObject({
          code: 'MEDIA_NOT_FOUND',
          details: { mediaId },
        });
      }
      const ticket = (
        await http()
          .post('/v1/customer/media/uploads')
          .set('Authorization', as(user))
          .send({ purpose: 'feed.seller-document', contentType: 'image/png' })
          .expect(201)
      ).body as { mediaId: string };
      try {
        const res = await apply(user, {
          documentMediaId: ticket.mediaId,
        }).expect(409);
        expect(res.body).toMatchObject({
          code: 'MEDIA_NOT_READY',
          details: { mediaId: ticket.mediaId },
        });
      } finally {
        await prisma.media.delete({ where: { id: ticket.mediaId } });
      }
    });

    it('takes only images as a seller document', async () => {
      const user = await customer('feed-pdf');
      const res = await http()
        .post('/v1/customer/media/uploads')
        .set('Authorization', as(user))
        .send({
          purpose: 'feed.seller-document',
          contentType: 'application/pdf',
        })
        .expect(415);
      expect(codeOf(res)).toBe('MEDIA_CONTENT_TYPE_NOT_ALLOWED');
    });
  });

  describe('GET /customer/feed/me for a seller', () => {
    it('is approved, counting a listing past its end as expired at once (D-7)', async () => {
      const user = await customer('feed-me-seller');
      const application = (await apply(user).expect(201)).body as Application;
      await approve(user, application.id);
      await listing(user.userId);
      await listing(user.userId, { expiresAt: past() });
      await listing(user.userId, { status: 'paused' });
      await listing(user.userId, { status: 'paused', expiresAt: past() });
      await listing(user.userId, { status: 'removed' });
      const status = await me(user);
      expect(status.sellerStatus).toBe('approved');
      expect(status.application).toMatchObject({
        id: application.id,
        status: 'approved',
      });
      expect(status.listingCounts).toEqual({
        active: 1,
        paused: 1,
        expired: 2,
        removed: 1,
      });
    });
  });

  describe('public types and cities', () => {
    it('lists the visible types by sort order, without hidden ones', async () => {
      const hidden = await newType(true);
      const visible = await newType();
      const res = await http().get('/v1/public/feed/types').expect(200);
      const items = (res.body as { items: Record<string, unknown>[] }).items;
      const codes = items.map((type) => type.code);
      expect(codes.slice(0, 5)).toEqual([
        'alfalfa',
        'barley',
        'concentrate',
        'straw',
        'corn',
      ]);
      expect(codes).toContain(visible.code);
      expect(codes).not.toContain(hidden.code);
      expect(Object.keys(items[0] ?? {}).sort()).toEqual([
        'code',
        'id',
        'name',
        'sortOrder',
      ]);
    });

    // The only call of the cities route in this suite: its answer is kept 60 s.
    it('puts the coverage cities first, then the cities of live listings', async () => {
      const seller = await customer('feed-cities');
      const city = `مدينة ${randomUUID().slice(0, 6)}`;
      const gone = `مدينة ${randomUUID().slice(0, 6)}`;
      await listing(seller.userId, { city });
      await listing(seller.userId, { city: gone, expiresAt: past() });
      const coverage = (
        (await http().get('/v1/public/coverage/cities').expect(200)).body as {
          cities: string[];
        }
      ).cities;
      const cities = (
        (await http().get('/v1/public/feed/cities').expect(200)).body as {
          cities: string[];
        }
      ).cities;
      expect(cities.slice(0, coverage.length)).toEqual(coverage);
      expect(cities.indexOf(city)).toBeGreaterThanOrEqual(coverage.length);
      expect(cities).not.toContain(gone);
    });
  });

  describe('admin types', () => {
    it('adds, renames and hides a type, audited, with its live listings count', async () => {
      const created = await newType();
      expect(created).toMatchObject({
        sortOrder: 900,
        isHidden: false,
        activeListingsCount: 0,
      });
      const seller = await customer('feed-type-count');
      await listing(seller.userId, { typeId: created.id });
      await listing(seller.userId, { typeId: created.id, expiresAt: past() });
      const changed = (
        await http()
          .patch(`/v1/admin/feed/types/${created.id}`)
          .set('Authorization', as(admin))
          .send({
            name: { ar: 'تبن قمح', en: 'Wheat straw' },
            isHidden: true,
          })
          .expect(200)
      ).body as AdminType;
      expect(changed).toMatchObject({
        id: created.id,
        code: created.code,
        name: { ar: 'تبن قمح', en: 'Wheat straw' },
        sortOrder: 900,
        isHidden: true,
        activeListingsCount: 1,
      });
      const visibleOnly = (
        (
          await http()
            .get('/v1/admin/feed/types')
            .set('Authorization', as(admin))
            .expect(200)
        ).body as { items: AdminType[] }
      ).items;
      expect(visibleOnly.map((type) => type.id)).not.toContain(created.id);
      const all = (
        (
          await http()
            .get('/v1/admin/feed/types?includeHidden=true')
            .set('Authorization', as(admin))
            .expect(200)
        ).body as { items: AdminType[] }
      ).items;
      expect(all.find((type) => type.id === created.id)).toEqual(changed);
      const audit = await prisma.auditLog.findMany({
        where: { entityId: created.id },
        orderBy: { createdAt: 'asc' },
      });
      expect(audit.map((row) => row.action)).toEqual([
        'feed.type.created',
        'feed.type.updated',
      ]);
      for (const row of audit) expect(row.ip).not.toBeNull();
      expect(audit[1]?.before).toMatchObject({ isHidden: 'false' });
      expect(audit[1]?.after).toMatchObject({
        isHidden: 'true',
        nameAr: 'تبن قمح',
      });
    });

    it('refuses a taken code, a bad code and an unknown id', async () => {
      const taken = await http()
        .post('/v1/admin/feed/types')
        .set('Authorization', as(admin))
        .send({
          code: 'alfalfa',
          name: { ar: 'برسيم', en: 'Alfalfa' },
          sortOrder: 1,
        })
        .expect(409);
      expect(codeOf(taken)).toBe('FEED_TYPE_CODE_TAKEN');
      const bad = await http()
        .post('/v1/admin/feed/types')
        .set('Authorization', as(admin))
        .send({
          code: 'Wheat Straw',
          name: { ar: 'تبن', en: 'Straw' },
          sortOrder: 1000,
        })
        .expect(400);
      expect(codeOf(bad)).toBe('VALIDATION_FAILED');
      const unknown = await http()
        .patch(`/v1/admin/feed/types/${randomUUID()}`)
        .set('Authorization', as(admin))
        .send({ sortOrder: 2 })
        .expect(404);
      expect(codeOf(unknown)).toBe('NOT_FOUND');
    });

    it('answers 403 to a customer token', async () => {
      const user = await customer('feed-admin-customer');
      await http()
        .get('/v1/admin/feed/types')
        .set('Authorization', as(user))
        .expect(403);
    });
  });

  describe('admin settings', () => {
    it('replaces the rules, audited; the answer is the next GET and the cap reaches /me', async () => {
      const body: Settings = {
        listingDays: 45,
        expiringSoonHours: 72,
        buyRequestDays: 10,
        maxActiveListings: 15,
      };
      const saved = (
        await http()
          .put('/v1/admin/feed/settings')
          .set('Authorization', as(admin))
          .send(body)
          .expect(200)
      ).body as Settings;
      expect(saved).toEqual(body);
      expect(
        (
          await http()
            .get('/v1/admin/feed/settings')
            .set('Authorization', as(admin))
            .expect(200)
        ).body,
      ).toEqual(body);
      expect((await me(await customer('feed-cap'))).maxActiveListings).toBe(15);
      const audit = await prisma.auditLog.findFirst({
        where: { action: 'feed.settings.updated', actorId: admin.userId },
        orderBy: { createdAt: 'desc' },
      });
      expect(audit?.after).toEqual({
        listingDays: '45',
        expiringSoonHours: '72',
        buyRequestDays: '10',
        maxActiveListings: '15',
      });
      expect(audit?.ip).not.toBeNull();
    });

    it.each([
      ['listingDays below 7', { listingDays: 6 }, 'listingDays'],
      [
        'expiringSoonHours above 168',
        { expiringSoonHours: 169 },
        'expiringSoonHours',
      ],
      ['buyRequestDays above 60', { buyRequestDays: 61 }, 'buyRequestDays'],
      ['maxActiveListings of 0', { maxActiveListings: 0 }, 'maxActiveListings'],
      [
        'expiringSoonHours not under listingDays × 24',
        { listingDays: 7, expiringSoonHours: 168 },
        'expiringSoonHours',
      ],
    ])('answers VALIDATION_FAILED for %s', async (_, overrides, field) => {
      const res = await http()
        .put('/v1/admin/feed/settings')
        .set('Authorization', as(admin))
        .send({
          listingDays: 30,
          expiringSoonHours: 48,
          buyRequestDays: 14,
          maxActiveListings: 20,
          ...overrides,
        })
        .expect(400);
      expect(res.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [expect.objectContaining({ field }) as unknown],
      });
    });
  });
});
