import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { PrismaService } from '@infra/database/prisma.service';
import { isoBmffVideo } from '@modules/media/iso-bmff-video.fake';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type StoryBody = {
  id: string;
  status: string;
  isExpired?: boolean;
  mediaKind: string;
  mediaUrl: string | null;
  authorName: string;
  caption: string | null;
  orderId: string | null;
  orderNumber: string | null;
  rejectionReason: string | null;
  reviewedAt: string | null;
  vendor: { id: string; name: { ar: string; en: string } } | null;
  createdAt: string;
  authorType: string;
  durationMs: number | null;
  link: { kind: string; id: string } | null;
  publishedAt: string | null;
  expiresAt: string | null;
  viewCount: number;
};
type GroupsBody = {
  items: { key: string; authorType: string; stories: { id: string }[] }[];
};
type StoryPage = { items: StoryBody[]; nextCursor: string | null };

const UNKNOWN_ID = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';

/**
 * Pickup stories end to end (PLD-DES-1): a customer uploads a `stories.media` file and
 * posts it for a collected order, the refusals (an order not received, a second story,
 * another's order or file), the admin review queue, approve and reject (audited), the
 * public feed of approved stories only, and the audiences of each route. Orders are
 * real: placed for pickup, then moved by the admin to `collected`. v1.1 (STY-API-1): vendor
 * and Jazlah stories behind `vendorStories`, the review mode and visibility, hide, the
 * stories bar, views, expiry, the review header, the 30 s video cap and the one-time
 * `story_published` bonus. It writes the feature flags, so it runs serially.
 */
describe('Stories (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let checkout: CheckoutSteps;
  let admin: TestUser;
  let vendorOwner: TestUser;
  let vendorId: string;
  let options: CatalogOptions;
  let productId: string;
  let platformVendorId: string;
  let savedFeatures: unknown;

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
    vendors = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, vendors);
    checkout = new CheckoutSteps(vendors, catalog);
    const vendor = await vendors.approvedVendor('stories-vendor');
    admin = vendor.admin;
    vendorOwner = vendor.owner;
    vendorId = vendor.vendorId;
    options = await catalog.options(admin);
    productId = await catalog.published(vendor.owner, admin, options);
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings?.features ?? {};
    // Jazlah's store: the seeded one, or a store made platform for this suite.
    const platform = await prisma.vendor.findFirst({
      where: { isPlatform: true },
      select: { id: true },
    });
    platformVendorId =
      platform?.id ?? (await vendors.approvedVendor('stories-jazlah')).vendorId;
    if (platform === null)
      await prisma.vendor.update({
        where: { id: platformVendorId },
        data: { isPlatform: true },
      });
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    const storySettings = await prisma.storySettings.findMany({
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: storySettings.map((row) => row.id) } },
    });
    await prisma.storySettings.deleteMany({});
    // Stories restrict their order, customer, store and file.
    const stories = await prisma.story.findMany({
      where: { vendorId: { in: [vendorId, platformVendorId] } },
      select: { id: true, userId: true },
    });
    const storyIds = stories.map((story) => story.id);
    const authorIds = stories.map((story) => story.userId);
    await prisma.pointsTransaction.deleteMany({
      where: { userId: { in: authorIds } },
    });
    await prisma.pointsAccount.deleteMany({
      where: { userId: { in: authorIds } },
    });
    await prisma.auditLog.deleteMany({ where: { entityId: { in: storyIds } } });
    await prisma.story.deleteMany({ where: { id: { in: storyIds } } });
    const orders = await prisma.order.findMany({
      where: { vendorId },
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: orders.map((order) => order.id) } },
    });
    await prisma.order.deleteMany({ where: { vendorId } });
    await catalog.cleanUp();
    await vendors.cleanUp();
    await app.close();
  });

  const bearer = (user: TestUser): [string, string] => [
    'Authorization',
    `Bearer ${user.accessToken}`,
  ];
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;

  /** A named customer with a pickup order of the product, moved by the admin up to `until`. */
  async function orderOf(
    label: string,
    until: 'new' | 'ready' | 'collected' = 'collected',
  ): Promise<{ user: TestUser; orderId: string; number: string }> {
    const user = await checkout.namedCustomer(label);
    await checkout.addToCart(user, productId, options, 1);
    await checkout.choosePickupDay(user);
    const { order } = (await checkout.place(user).expect(201))
      .body as PlacedOrderBody;
    const steps = { new: [], ready: ['confirmed', 'preparing', 'ready'] };
    for (const to of until === 'collected'
      ? [...steps.ready, 'collected']
      : steps[until]) {
      await catalog.http
        .post(`/v1/admin/orders/${order.id}/transition`)
        .set(...bearer(admin))
        .send({ to })
        .expect(200);
    }
    return { user, orderId: order.id, number: order.number };
  }

  const photoOf = (user: TestUser) =>
    vendors.uploadedFile(user, 'customer', 'stories.media', 'png');

  const post = (user: TestUser, body: object) =>
    catalog.http
      .post('/v1/customer/stories')
      .set(...bearer(user))
      .send(body);

  const review = (id: string, action: 'approve' | 'reject', body = {}) =>
    catalog.http
      .post(`/v1/admin/stories/${id}/${action}`)
      .set(...bearer(admin))
      .send(body);

  async function publicIds(): Promise<string[]> {
    const page = (
      await catalog.http.get('/v1/public/stories?limit=50').expect(200)
    ).body as StoryPage;
    return page.items.map((story) => story.id);
  }

  it('uploads a photo and posts it for a collected order: pending, with the first name, the order and the store', async () => {
    const { user, orderId, number } = await orderOf('stories-post');
    const mediaId = await photoOf(user);

    const res = await post(user, {
      orderId,
      mediaId,
      caption: '  مفطح العزيمة وصل طازج  ',
    }).expect(201);

    const story = res.body as StoryBody;
    expect(story).toMatchObject({
      status: 'pending',
      mediaKind: 'photo',
      caption: 'مفطح العزيمة وصل طازج',
      orderId,
      orderNumber: number,
      rejectionReason: null,
      reviewedAt: null,
      vendor: { id: vendorId },
    });
    expect(story.authorName).not.toContain(' ');
    expect(story.mediaUrl).toMatch(/^https?:\/\//);
    const mine = (
      await catalog.http
        .get('/v1/customer/stories')
        .set(...bearer(user))
        .expect(200)
    ).body as StoryPage;
    expect(mine.items.map((item) => item.id)).toEqual([story.id]);
    expect(await publicIds()).not.toContain(story.id);
  });

  it('posts an MP4 video as a video story with its length, without a caption; a video over 30 s is refused at upload', async () => {
    const { user, orderId } = await orderOf('stories-video');
    const mediaId = await vendors.uploadedFile(
      user,
      'customer',
      'stories.media',
      'mp4',
      isoBmffVideo(12_000),
    );

    const res = await post(user, { orderId, mediaId, caption: ' ' }).expect(
      201,
    );

    expect(res.body as StoryBody).toMatchObject({
      mediaKind: 'video',
      durationMs: 12_000,
      caption: null,
      authorType: 'customer',
      link: null,
    });
    await expect(
      vendors.uploadedFile(
        user,
        'customer',
        'stories.media',
        'mp4',
        isoBmffVideo(30_001),
      ),
    ).rejects.toThrow();
  });

  it('refuses an order not received yet (STORY_ORDER_NOT_DELIVERED) and a second story of the order (STORY_ALREADY_EXISTS)', async () => {
    const pending = await orderOf('stories-not-delivered', 'ready');
    const media = await photoOf(pending.user);
    const refused = await post(pending.user, {
      orderId: pending.orderId,
      mediaId: media,
    }).expect(409);
    expect(refused.body as ErrorResponseBody).toMatchObject({
      code: 'STORY_ORDER_NOT_DELIVERED',
      details: { status: 'ready' },
    });

    const { user, orderId } = await orderOf('stories-duplicate');
    const first = await photoOf(user);
    const second = await photoOf(user);
    await post(user, { orderId, mediaId: first }).expect(201);
    const again = await post(user, { orderId, mediaId: second }).expect(409);
    expect(codeOf(again.body)).toBe('STORY_ALREADY_EXISTS');
  });

  it('answers NOT_FOUND for another customer’s order and MEDIA_NOT_FOUND for another’s file or purpose, VALIDATION_FAILED for bad input', async () => {
    const owner = await orderOf('stories-owner');
    const stranger = await orderOf('stories-stranger');
    const strangerFile = await photoOf(stranger.user);

    const notMine = await post(stranger.user, {
      orderId: owner.orderId,
      mediaId: strangerFile,
    }).expect(404);
    expect(codeOf(notMine.body)).toBe('NOT_FOUND');
    const theirFile = await post(owner.user, {
      orderId: owner.orderId,
      mediaId: strangerFile,
    }).expect(404);
    expect(codeOf(theirFile.body)).toBe('MEDIA_NOT_FOUND');
    const document = await vendors.uploadedFile(
      owner.user,
      'customer',
      'vendor.document',
      'pdf',
    );
    const wrongPurpose = await post(owner.user, {
      orderId: owner.orderId,
      mediaId: document,
    }).expect(404);
    expect(codeOf(wrongPurpose.body)).toBe('MEDIA_NOT_FOUND');
    const invalid = await post(owner.user, {
      orderId: 'not-a-uuid',
      mediaId: strangerFile,
      caption: 'x'.repeat(301),
    }).expect(400);
    expect(codeOf(invalid.body)).toBe('VALIDATION_FAILED');
  });

  it('lets an admin approve and reject from the queue, audited; the feed shows approved stories only', async () => {
    const a = await orderOf('stories-approve');
    const b = await orderOf('stories-reject');
    const approved = (
      await post(a.user, {
        orderId: a.orderId,
        mediaId: await photoOf(a.user),
      }).expect(201)
    ).body as StoryBody;
    const rejected = (
      await post(b.user, {
        orderId: b.orderId,
        mediaId: await photoOf(b.user),
      }).expect(201)
    ).body as StoryBody;

    const queue = (
      await catalog.http
        .get('/v1/admin/stories?status=pending&limit=50')
        .set(...bearer(admin))
        .expect(200)
    ).body as StoryPage;
    expect(queue.items.map((item) => item.id)).toEqual(
      expect.arrayContaining([approved.id, rejected.id]),
    );
    expect(queue.items.every((item) => item.status === 'pending')).toBe(true);

    const yes = (await review(approved.id, 'approve').expect(200))
      .body as StoryBody;
    expect(yes.status).toBe('approved');
    expect(yes.reviewedAt).not.toBeNull();
    const no = (
      await review(rejected.id, 'reject', {
        reason: 'الصورة غير واضحة',
      }).expect(200)
    ).body as StoryBody;
    expect(no).toMatchObject({
      status: 'rejected',
      rejectionReason: 'الصورة غير واضحة',
    });
    expect(
      codeOf(
        (await review(approved.id, 'reject', { reason: 'لا' }).expect(409))
          .body,
      ),
    ).toBe('STORY_ALREADY_REVIEWED');
    expect(codeOf((await review(UNKNOWN_ID, 'approve').expect(404)).body)).toBe(
      'NOT_FOUND',
    );
    expect(
      codeOf((await review(rejected.id, 'reject', {}).expect(400)).body),
    ).toBe('VALIDATION_FAILED');
    expect(
      await prisma.auditLog.findMany({
        where: { entityId: { in: [approved.id, rejected.id] } },
        select: {
          action: true,
          actorId: true,
          entityId: true,
          entityLabel: true,
          ip: true,
          before: true,
          after: true,
        },
        orderBy: { action: 'asc' },
      }),
    ).toMatchObject([
      {
        action: 'stories.story.approved',
        actorId: admin.userId,
        entityId: approved.id,
        entityLabel: expect.any(String) as unknown,
        ip: expect.any(String) as unknown,
        before: { status: 'pending' },
        after: { status: 'approved' },
      },
      {
        action: 'stories.story.rejected',
        actorId: admin.userId,
        entityId: rejected.id,
        entityLabel: expect.any(String) as unknown,
        ip: expect.any(String) as unknown,
        // R-A-4: the reason in after, not metadata.
        before: { status: 'pending' },
        after: { status: 'rejected', reason: 'الصورة غير واضحة' },
      },
    ]);

    const feed = await publicIds();
    expect(feed).toContain(approved.id);
    expect(feed).not.toContain(rejected.id);
    const publicStory = (
      (await catalog.http.get('/v1/public/stories?limit=50').expect(200))
        .body as { items: Record<string, unknown>[] }
    ).items.find((item) => item['id'] === approved.id);
    // Build 4's fields are all still there; v1.1 only adds.
    expect(Object.keys(publicStory ?? {}).sort()).toEqual([
      'authorName',
      'authorType',
      'caption',
      'createdAt',
      'durationMs',
      'expiresAt',
      'id',
      'link',
      'mediaKind',
      'mediaUrl',
      'publishedAt',
      'vendor',
    ]);
    const mine = (
      await catalog.http.get('/v1/customer/stories').set(...bearer(b.user))
    ).body as StoryPage;
    expect(mine.items[0]?.rejectionReason).toBe('الصورة غير واضحة');
  });

  const setFlag = (flag: 'vendorStories' | 'loyalty', on: boolean) =>
    prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = jsonb_set("features", ARRAY[${flag}]::text[], ${on ? 'true' : 'false'}::jsonb)
      WHERE "singleton"`;

  const asAdmin = (method: 'get' | 'post' | 'put', path: string) =>
    catalog.http[method](path).set(...bearer(admin));

  /** A customer's approved story, ready in the feed. */
  async function approvedStory(label: string) {
    const { user, orderId } = await orderOf(label);
    const story = (
      await post(user, { orderId, mediaId: await photoOf(user) }).expect(201)
    ).body as StoryBody;
    return {
      user,
      story: (await review(story.id, 'approve').expect(200)).body as StoryBody,
    };
  }

  async function groupKeys(): Promise<string[]> {
    const body = (
      await catalog.http.get('/v1/public/stories/groups').expect(200)
    ).body as GroupsBody;
    return body.items.map((group) => group.key);
  }

  it('keeps vendor and Jazlah stories behind vendorStories: FEATURE_DISABLED while off', async () => {
    await setFlag('vendorStories', false);
    const file = await vendors.uploadedFile(
      vendorOwner,
      'vendor',
      'stories.media',
      'png',
    );

    const vendorPost = await catalog.http
      .post('/v1/vendor/stories')
      .set(...bearer(vendorOwner))
      .send({ mediaId: file })
      .expect(404);
    expect(codeOf(vendorPost.body)).toBe('FEATURE_DISABLED');
    const adminPost = await asAdmin('post', '/v1/admin/stories')
      .send({ mediaId: file })
      .expect(404);
    expect(codeOf(adminPost.body)).toBe('FEATURE_DISABLED');
    await catalog.http
      .get('/v1/vendor/stories')
      .set(...bearer(vendorOwner))
      .expect(404);
  });

  it('lets a vendor post an offer story linked to its product, reviewed like a customer’s; Jazlah’s is live at once; the bar groups them, Jazlah first', async () => {
    await setFlag('vendorStories', true);
    try {
      const vendorFile = await vendors.uploadedFile(
        vendorOwner,
        'vendor',
        'stories.media',
        'mp4',
        isoBmffVideo(8_000),
      );
      const offer = (
        await catalog.http
          .post('/v1/vendor/stories')
          .set(...bearer(vendorOwner))
          .send({
            mediaId: vendorFile,
            caption: 'عرض الويكند',
            link: { kind: 'product', id: productId },
          })
          .expect(201)
      ).body as StoryBody;
      expect(offer).toMatchObject({
        authorType: 'vendor',
        status: 'pending',
        mediaKind: 'video',
        durationMs: 8_000,
        orderId: null,
        link: { kind: 'product', id: productId },
        vendor: { id: vendorId },
        publishedAt: null,
      });
      const notMine = await catalog.http
        .post('/v1/vendor/stories')
        .set(...bearer(vendorOwner))
        .send({
          mediaId: vendorFile,
          link: { kind: 'store', id: platformVendorId },
        })
        .expect(400);
      expect(codeOf(notMine.body)).toBe('VALIDATION_FAILED');
      const again = await catalog.http
        .post('/v1/vendor/stories')
        .set(...bearer(vendorOwner))
        .send({ mediaId: vendorFile })
        .expect(409);
      expect(again.body).toMatchObject({
        code: 'STORY_MEDIA_IN_USE',
        details: { mediaId: vendorFile },
      });
      const mine = (
        await catalog.http
          .get('/v1/vendor/stories')
          .set(...bearer(vendorOwner))
          .expect(200)
      ).body as StoryPage;
      expect(mine.items.map((item) => item.id)).toContain(offer.id);
      await review(offer.id, 'approve').expect(200);

      const adminFile = await vendors.uploadedFile(
        admin,
        'admin',
        'stories.media',
        'png',
      );
      const jazlah = (
        await asAdmin('post', '/v1/admin/stories')
          .send({ mediaId: adminFile, link: { kind: 'store', id: vendorId } })
          .expect(201)
      ).body as StoryBody;
      expect(jazlah).toMatchObject({
        authorType: 'platform',
        status: 'approved',
        vendor: { id: platformVendorId },
      });
      expect(jazlah.publishedAt).not.toBeNull();
      const customer = await approvedStory('stories-groups');

      const keys = await groupKeys();
      expect(keys[0]).toBe('platform');
      expect(keys).toEqual(
        expect.arrayContaining([
          `vendor:${vendorId}`,
          expect.stringMatching(/^customer:[0-9a-f]{16}$/),
        ]),
      );
      expect(await publicIds()).toEqual(
        expect.arrayContaining([offer.id, jazlah.id, customer.story.id]),
      );

      // Off again: customers' stories stay, vendors' and Jazlah's leave the feed.
      await setFlag('vendorStories', false);
      const feed = await publicIds();
      expect(feed).toContain(customer.story.id);
      expect(feed).not.toContain(offer.id);
      expect(feed).not.toContain(jazlah.id);
      expect(await groupKeys()).not.toContain('platform');
    } finally {
      await setFlag('vendorStories', false);
    }
  });

  it('reads and sets the review mode and visibility (audited); post-moderation publishes at once for the visibility hours', async () => {
    expect(
      (await catalog.http.get('/v1/public/stories/settings').expect(200)).body,
    ).toEqual({ moderation: 'pre', visibilityHours: 24 });
    const invalid = await asAdmin('put', '/v1/admin/stories/settings')
      .send({ moderation: 'later', visibilityHours: 0 })
      .expect(400);
    expect(codeOf(invalid.body)).toBe('VALIDATION_FAILED');

    await asAdmin('put', '/v1/admin/stories/settings')
      .send({ moderation: 'post', visibilityHours: 48 })
      .expect(200);
    try {
      expect(
        (await asAdmin('get', '/v1/admin/stories/settings').expect(200)).body,
      ).toEqual({ moderation: 'post', visibilityHours: 48 });
      const { user, orderId } = await orderOf('stories-post-moderation');
      const story = (
        await post(user, { orderId, mediaId: await photoOf(user) }).expect(201)
      ).body as StoryBody;
      expect(story.status).toBe('approved');
      expect(
        new Date(story.expiresAt!).getTime() -
          new Date(story.publishedAt!).getTime(),
      ).toBe(48 * 3_600_000);
      expect(await publicIds()).toContain(story.id);
      const audits = await prisma.auditLog.findMany({
        where: { action: 'stories.settings.updated', actorId: admin.userId },
      });
      expect(audits).toMatchObject([
        {
          before: { moderation: 'pre', visibilityHours: '24' },
          after: { moderation: 'post', visibilityHours: '48' },
        },
      ]);
    } finally {
      await asAdmin('put', '/v1/admin/stories/settings')
        .send({ moderation: 'pre', visibilityHours: 24 })
        .expect(200);
    }
  });

  it('hides a published story (audited, STORY_NOT_PUBLISHED otherwise); a pre-review story earns story_published once, even after hide and a second approve', async () => {
    await setFlag('loyalty', true);
    try {
      const { user, story } = await approvedStory('stories-hide');
      const hidden = (
        await asAdmin('post', `/v1/admin/stories/${story.id}/hide`)
          .send({ reason: 'مخالفة للسياسة' })
          .expect(200)
      ).body as StoryBody;
      expect(hidden).toMatchObject({
        status: 'hidden',
        rejectionReason: 'مخالفة للسياسة',
      });
      expect(await publicIds()).not.toContain(story.id);
      expect(codeOf((await review(story.id, 'approve').expect(409)).body)).toBe(
        'STORY_ALREADY_REVIEWED',
      );
      expect(
        codeOf(
          (
            await asAdmin('post', `/v1/admin/stories/${story.id}/hide`)
              .send({ reason: 'مرة ثانية' })
              .expect(409)
          ).body,
        ),
      ).toBe('STORY_NOT_PUBLISHED');
      expect(
        await prisma.pointsTransaction.findMany({
          where: { userId: user.userId, type: 'bonus' },
          select: { idempotencyKey: true },
        }),
      ).toEqual([{ idempotencyKey: `bonus:story_published:${story.id}` }]);
      expect(
        await prisma.auditLog.count({
          where: { entityId: story.id, action: 'stories.story.hidden' },
        }),
      ).toBe(1);
      const hiddenList = (
        await asAdmin('get', '/v1/admin/stories?status=hidden&limit=50').expect(
          200,
        )
      ).body as StoryPage;
      expect(hiddenList.items.map((item) => item.id)).toContain(story.id);
    } finally {
      await setFlag('loyalty', false);
    }
  });

  it('counts views of live stories only, drops a story at its expiry, and gives the review header', async () => {
    const { story } = await approvedStory('stories-views');
    const pending = await orderOf('stories-views-pending');
    const waiting = (
      await post(pending.user, {
        orderId: pending.orderId,
        mediaId: await photoOf(pending.user),
      }).expect(201)
    ).body as StoryBody;

    await catalog.http.post(`/v1/public/stories/${story.id}/views`).expect(204);
    await catalog.http.post(`/v1/public/stories/${story.id}/views`).expect(204);
    await catalog.http
      .post(`/v1/public/stories/${waiting.id}/views`)
      .expect(404);
    const listed = (
      await asAdmin('get', '/v1/admin/stories?status=approved&limit=50').expect(
        200,
      )
    ).body as StoryPage;
    expect(listed.items.find((item) => item.id === story.id)).toMatchObject({
      viewCount: 2,
      isExpired: false,
    });

    const header = (
      await asAdmin('get', '/v1/admin/stories/counts').expect(200)
    ).body as Record<string, number | null>;
    expect(Object.keys(header).sort()).toEqual([
      'approved',
      'avgReviewMinutes',
      'expired',
      'hidden',
      'pending',
      'pointsAwarded',
      'publishedThisWeek',
      'rejected',
    ]);
    expect(header['pending']).toBeGreaterThanOrEqual(1);
    expect(header['publishedThisWeek']).toBeGreaterThanOrEqual(1);
    expect(header['avgReviewMinutes']).not.toBeNull();

    await prisma.story.update({
      where: { id: story.id },
      data: {
        publishedAt: new Date(Date.now() - 25 * 3_600_000),
        expiresAt: new Date(Date.now() - 3_600_000),
      },
    });
    expect(await publicIds()).not.toContain(story.id);
    await catalog.http.post(`/v1/public/stories/${story.id}/views`).expect(404);

    // Expired: out of the approved tab and its count, in the expired one, marked so.
    const tab = async (status: string) =>
      (
        (
          await asAdmin(
            'get',
            `/v1/admin/stories?status=${status}&limit=50`,
          ).expect(200)
        ).body as StoryPage
      ).items.find((item) => item.id === story.id);
    expect(await tab('approved')).toBeUndefined();
    expect(await tab('expired')).toMatchObject({
      status: 'approved',
      isExpired: true,
    });
    const after = (await asAdmin('get', '/v1/admin/stories/counts').expect(200))
      .body as Record<string, number>;
    expect(after['approved']).toBe(header['approved']! - 1);
    expect(after['expired']).toBe(header['expired']! + 1);
  });

  it('keeps each route to its audience: 401 without a token, 403 with another audience’s', async () => {
    const customer = await checkout.namedCustomer('stories-auth');

    expect(
      codeOf((await catalog.http.get('/v1/customer/stories').expect(401)).body),
    ).toBe('UNAUTHORIZED');
    await catalog.http.post('/v1/customer/stories').send({}).expect(401);
    await catalog.http.get('/v1/admin/stories').expect(401);
    await catalog.http
      .get('/v1/admin/stories')
      .set(...bearer(customer))
      .expect(403);
    await catalog.http
      .post(`/v1/admin/stories/${UNKNOWN_ID}/approve`)
      .set(...bearer(customer))
      .expect(403);
    // A vendor, even the owner of the story's store, is not an admin: 403 before the
    // story is looked up (an unknown id would be 404 for an admin).
    for (const verb of ['approve', 'reject'] as const) {
      const refused = await catalog.http
        .post(`/v1/admin/stories/${UNKNOWN_ID}/${verb}`)
        .set(...bearer(vendorOwner))
        .send(verb === 'reject' ? { reason: 'لا' } : {})
        .expect(403);
      expect(codeOf(refused.body)).toBe('FORBIDDEN');
    }
    const customerReject = await catalog.http
      .post(`/v1/admin/stories/${UNKNOWN_ID}/reject`)
      .set(...bearer(customer))
      .send({ reason: 'لا' })
      .expect(403);
    expect(codeOf(customerReject.body)).toBe('FORBIDDEN');
    await catalog.http
      .get('/v1/admin/stories')
      .set(...bearer(vendorOwner))
      .expect(403);
    await catalog.http
      .get('/v1/customer/stories')
      .set(...bearer(admin))
      .expect(403);
    await catalog.http.get('/v1/public/stories').expect(200);
  });
});
