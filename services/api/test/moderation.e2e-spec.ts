import { randomUUID } from 'node:crypto';
import { getQueueToken } from '@nestjs/bullmq';
import type { INestApplication } from '@nestjs/common';
import type { Queue } from 'bullmq';
import request from 'supertest';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { PrismaService } from '@infra/database/prisma.service';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { UsersService } from '@modules/users';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type CustomerReport = {
  id: string;
  number: number;
  targetType: string;
  targetId: string;
  reason: string;
  status: string;
  createdAt: string;
};
type ReportAction = {
  action: string;
  note: string | null;
  at: string;
  by: { id: string; name: string } | null;
};
type ReportDetail = CustomerReport & {
  note: string | null;
  reporter: { id: string; name: string };
  reportedUser: { id: string; name: string; feedBanned: boolean };
  context: { type: string; id: string; title: string; status: string };
  previousReports: number;
  actions: ReportAction[];
  allowedActions: string[];
  closedAt: string | null;
};
type ReportCounts = Record<
  'conversation' | 'listing' | 'buy_request',
  { open: number; in_review: number; closed: number }
>;
type Transcript = {
  conversationId: string;
  participants: { id: string; name: string }[];
  items: { id: string; senderId: string; type: string; body: string }[];
  nextCursor: string | null;
};
type BanState = {
  id: string;
  phone: string;
  isFeedSeller: boolean;
  feedBanned: boolean;
  feedBannedAt: string | null;
  feedBanReason: string | null;
  bannedBy: { id: string; name: string } | null;
  reportId: string | null;
};
type Application = {
  id: string;
  status: string;
  applicant: { id: string; phone: string; isFeedSeller: boolean };
  businessName: string;
  document: unknown;
  decidedAt: string | null;
  decidedBy: { id: string } | null;
  rejectionReasonCode: string | null;
  rejectionNote: string | null;
  allowedActions: string[];
};
type AdminPost = {
  id: string;
  status: string;
  openReports: number;
  removedAt: string | null;
  removedReasonCode: string | null;
  removedNote: string | null;
  createdAt: string;
  seller?: { id: string; feedBanned: boolean; phone?: string };
  owner?: { id: string; phone: string; feedBanned: boolean };
  removedBy?: { id: string } | null;
  reports?: { id: string; targetType: string; status: string }[];
  allowedActions?: string[];
};
type Page<T> = { items: T[]; nextCursor: string | null };
type AuditField = { key: string; label: string; value: string | null };
type AuditDetail = {
  ip: string | null;
  before: AuditField[] | null;
  after: AuditField[] | null;
};
type ListingCounts = Record<
  | 'reported'
  | 'published'
  | 'removedOrBanned'
  | 'active'
  | 'paused'
  | 'expired'
  | 'removed',
  number
>;
type ErrorBody = {
  code: string;
  details?: Record<string, unknown> | { field: string }[];
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** Matchers typed `unknown`, so object literals holding them stay type-safe. */
const anyString: unknown = expect.any(String);
const anyNumber: unknown = expect.any(Number);

/**
 * Feed moderation end to end (#150 FED-API-2, contract
 * docs/contracts/v11-part4/moderation.md §3, §5.1–§5.5, §6, §9): customer reports, the
 * admin reports desk (actions, cascades, the audited transcript), feed bans and what they
 * block, seller applications, and the listings and buy-requests desk. Writes the `feed` and
 * `chat` flags (operations settings), restored, so it runs in the serial phase; every post
 * uses the suite's own city, and it deletes its reports, action rows, posts, applications,
 * conversations, audit rows and outbox facts.
 */
describe('Feed moderation (e2e)', () => {
  const clock = new TestClock();
  const tag = randomUUID().slice(0, 8);
  const city = `مدينة ${tag}`;
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  let alfalfaId: string;
  const users: TestUser[] = [];
  let savedFlags = { feed: false, chat: false };

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const setFlag = (flag: 'feed' | 'chat', on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object(${flag}::text, ${on}::boolean)
    WHERE "singleton"`;
  const errorOf = (res: request.Response) => res.body as ErrorBody;

  const customer = async (label: string): Promise<TestUser> => {
    const user = await journey.customer(label);
    users.push(user);
    return user;
  };
  /** An approved seller, as #150's approve leaves one: the application and `is_feed_seller`. */
  const seller = async (label: string): Promise<TestUser> => {
    const user = await customer(label);
    await prisma.feedSellerApplication.create({
      data: {
        userId: user.userId,
        businessName: `مؤسسة ${label} ${tag}`,
        city,
        status: 'approved',
        decidedAt: clock.now(),
      },
    });
    await app.get(UsersService).markFeedSeller(user.userId);
    return user;
  };
  const listing = (
    owner: TestUser,
    data: Partial<{
      status: 'active' | 'paused';
      expiresAt: Date;
      title: string;
      city: string;
    }> = {},
  ) =>
    prisma.feedListing.create({
      data: {
        sellerId: owner.userId,
        typeId: alfalfaId,
        title: `برسيم ${tag}`,
        quantity: 10,
        unit: 'bale',
        unitWeightKg: 20,
        priceHalalasPerUnit: 3800,
        city,
        latitude: 24.1556,
        longitude: 47.3346,
        deliveryAvailable: false,
        expiresAt: new Date(clock.now().getTime() + 10 * DAY_MS),
        ...data,
      },
      select: { id: true },
    });
  const buyRequest = (owner: TestUser, inCity = city) =>
    prisma.feedBuyRequest.create({
      data: {
        requesterId: owner.userId,
        typeId: alfalfaId,
        quantity: 5,
        unit: 'ton',
        city: inCity,
        notes: `ملاحظة ${tag}`,
        expiresAt: new Date(clock.now().getTime() + 10 * DAY_MS),
      },
      select: { id: true },
    });

  const report = (
    user: TestUser,
    targetType: string,
    targetId: string,
    reason = 'fraud',
    note: string | null = null,
  ) =>
    http()
      .post('/v1/customer/reports')
      .set('Authorization', as(user))
      .send({ targetType, targetId, reason, note });
  const reported = async (
    user: TestUser,
    targetType: string,
    targetId: string,
    reason = 'fraud',
  ) =>
    (await report(user, targetType, targetId, reason).expect(201))
      .body as CustomerReport;
  const detail = async (id: string) =>
    (
      await http()
        .get(`/v1/admin/feed/reports/${id}`)
        .set('Authorization', as(admin))
        .expect(200)
    ).body as ReportDetail;
  const act = (id: string, body: Record<string, unknown>) =>
    http()
      .post(`/v1/admin/feed/reports/${id}/actions`)
      .set('Authorization', as(admin))
      .send(body);
  const transcript = (
    id: string,
    query: Record<string, string | number> = {},
  ) =>
    http()
      .get(`/v1/admin/feed/reports/${id}/transcript`)
      .query(query)
      .set('Authorization', as(admin));
  const open = (user: TestUser, listingId: string) =>
    http()
      .post('/v1/customer/conversations')
      .set('Authorization', as(user))
      .send({ contextType: 'feed_listing', contextId: listingId });
  const conversation = async (user: TestUser, listingId: string) =>
    ((await open(user, listingId).expect(200)).body as { id: string }).id;
  const send = (user: TestUser, conversationId: string, text: string) =>
    http()
      .post(`/v1/customer/conversations/${conversationId}/messages`)
      .set('Authorization', as(user))
      .send({ clientMessageId: randomUUID(), type: 'text', body: text });
  const ban = (user: TestUser, reason: unknown = 'احتيال متكرر') =>
    http()
      .post(`/v1/admin/feed/users/${user.userId}/ban`)
      .set('Authorization', as(admin))
      .send({ reason });
  const unban = (user: TestUser) =>
    http()
      .post(`/v1/admin/feed/users/${user.userId}/unban`)
      .set('Authorization', as(admin))
      .send({});
  const adminGet = async <T>(path: string, query: object = {}) =>
    (
      await http()
        .get(path)
        .query(query)
        .set('Authorization', as(admin))
        .expect(200)
    ).body as T;
  /** The newest audit entry of `action` on `entityId`, as the audit log page reads it, in English. */
  const auditDetail = async (action: string, entityId: string) => {
    const row = await prisma.auditLog.findFirst({
      where: { action, entityId },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });
    return (
      await http()
        .get(`/v1/admin/audit-log/${row?.id}`)
        .set('Authorization', as(admin))
        .set('Accept-Language', 'en')
        .expect(200)
    ).body as AuditDetail;
  };
  const adminlessGet = async <T>(path: string, inCity: string) =>
    (await http().get(path).query({ city: inCity, limit: 50 }).expect(200))
      .body as T;
  const browseIds = async (path: string, inCity = city) =>
    (await adminlessGet<Page<{ id: string }>>(path, inCity)).items.map(
      (item) => item.id,
    );
  const notices = (userId: string, kind: string) =>
    prisma.outboxEvent.count({
      where: {
        sourceKey: { startsWith: 'feed-moderation:' },
        AND: [
          { payload: { path: ['userId'], equals: userId } },
          { payload: { path: ['kind'], equals: kind } },
        ],
      },
    });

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
    const isOn = (flag: string) =>
      typeof features === 'object' &&
      features !== null &&
      !Array.isArray(features) &&
      features[flag] === true;
    savedFlags = { feed: isOn('feed'), chat: isOn('chat') };
    const alfalfa = await prisma.feedType.findFirst({
      where: { code: 'alfalfa' },
    });
    if (alfalfa === null) throw new Error('The seeded alfalfa type is missing');
    alfalfaId = alfalfa.id;
    await setFlag('feed', true);
    await setFlag('chat', true);
  });

  afterEach(async () => {
    await setFlag('feed', true);
    await setFlag('chat', true);
  });

  afterAll(async () => {
    if (app === undefined) return;
    try {
      const userIds = users.map((user) => user.userId);
      const reports = await prisma.feedReport.findMany({
        where: {
          OR: [
            { reporterId: { in: userIds } },
            { reportedUserId: { in: userIds } },
          ],
        },
        select: { id: true },
      });
      const reportIds = reports.map((row) => row.id);
      const steps = await prisma.feedModerationActionLog.findMany({
        where: {
          OR: [{ actorId: admin.userId }, { reportId: { in: reportIds } }],
        },
        select: { id: true },
      });
      await prisma.outboxEvent.deleteMany({
        where: {
          sourceKey: { in: steps.map((step) => `feed-moderation:${step.id}`) },
        },
      });
      await prisma.notification.deleteMany({
        where: { userId: { in: userIds } },
      });
      await prisma.user.updateMany({
        where: { id: { in: userIds } },
        data: {
          feedBanned: false,
          feedBannedAt: null,
          feedBanReason: null,
          feedBannedBy: null,
          feedBanReportId: null,
        },
      });
      await prisma.feedModerationActionLog.deleteMany({
        where: { id: { in: steps.map((step) => step.id) } },
      });
      await prisma.feedReport.deleteMany({ where: { id: { in: reportIds } } });
      const conversations = await prisma.conversation.findMany({
        where: {
          OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }],
        },
        select: { id: true },
      });
      const conversationIds = conversations.map((row) => row.id);
      await prisma.chatMessage.deleteMany({
        where: { conversationId: { in: conversationIds } },
      });
      await prisma.conversation.deleteMany({
        where: { id: { in: conversationIds } },
      });
      await prisma.feedListing.deleteMany({
        where: { sellerId: { in: userIds } },
      });
      await prisma.feedBuyRequest.deleteMany({
        where: { requesterId: { in: userIds } },
      });
      await prisma.feedSellerApplication.deleteMany({
        where: { userId: { in: userIds } },
      });
      await prisma.auditLog.deleteMany({ where: { actorId: admin.userId } });
      await app
        .get<Queue>(getQueueToken(QUEUE_NAMES.chatPush))
        .obliterate({ force: true });
      await setFlag('feed', savedFlags.feed);
      await setFlag('chat', savedFlags.chat);
      await journey.cleanUp();
    } finally {
      await app.close();
    }
  });

  describe('signing in, permissions and the feed flag', () => {
    const id = randomUUID();
    const adminRoutes: [string, string][] = [
      ['get', '/v1/admin/feed/seller-applications'],
      ['get', '/v1/admin/feed/seller-applications/counts'],
      ['get', `/v1/admin/feed/seller-applications/${id}`],
      ['post', `/v1/admin/feed/seller-applications/${id}/approve`],
      ['post', `/v1/admin/feed/seller-applications/${id}/reject`],
      ['get', '/v1/admin/feed/listings'],
      ['get', '/v1/admin/feed/listings/counts'],
      ['get', `/v1/admin/feed/listings/${id}`],
      ['post', `/v1/admin/feed/listings/${id}/remove`],
      ['post', `/v1/admin/feed/listings/${id}/restore`],
      ['get', '/v1/admin/feed/buy-requests'],
      ['get', '/v1/admin/feed/buy-requests/counts'],
      ['get', `/v1/admin/feed/buy-requests/${id}`],
      ['post', `/v1/admin/feed/buy-requests/${id}/remove`],
      ['post', `/v1/admin/feed/buy-requests/${id}/restore`],
      ['get', '/v1/admin/feed/reports'],
      ['get', '/v1/admin/feed/reports/counts'],
      ['get', `/v1/admin/feed/reports/${id}`],
      ['post', `/v1/admin/feed/reports/${id}/actions`],
      ['get', `/v1/admin/feed/reports/${id}/transcript`],
      ['get', '/v1/admin/feed/banned-users'],
      ['get', `/v1/admin/feed/users/${id}/ban`],
      ['post', `/v1/admin/feed/users/${id}/ban`],
      ['post', `/v1/admin/feed/users/${id}/unban`],
    ];
    const call = (method: string, path: string) =>
      method === 'get' ? http().get(path) : http().post(path).send({});

    it('answers 401 without a token, on every admin route and the customer report', async () => {
      for (const [method, path] of [
        ...adminRoutes,
        ['post', '/v1/customer/reports'],
      ]) {
        const res = await call(method, path);
        expect([path, res.status, errorOf(res).code]).toEqual([
          path,
          401,
          'UNAUTHORIZED',
        ]);
      }
    });

    it('refuses a customer token on every admin route with 403 FORBIDDEN', async () => {
      const user = await customer('mod-auth-customer');
      for (const [method, path] of adminRoutes) {
        const res = await call(method, path).set('Authorization', as(user));
        expect([path, res.status, errorOf(res).code]).toEqual([
          path,
          403,
          'FORBIDDEN',
        ]);
      }
    });

    it('answers 404 FEATURE_DISABLED on every admin route while feed is off', async () => {
      await setFlag('feed', false);
      for (const [method, path] of adminRoutes) {
        const res = await call(method, path).set('Authorization', as(admin));
        expect([path, res.status, res.body]).toEqual([
          path,
          404,
          expect.objectContaining({
            code: 'FEATURE_DISABLED',
            details: { feature: 'feed' },
          }),
        ]);
      }
    });

    it('answers VALIDATION_FAILED for an id that is not a UUID', async () => {
      for (const path of [
        '/v1/admin/feed/reports/not-a-uuid',
        '/v1/admin/feed/listings/not-a-uuid',
        '/v1/admin/feed/users/not-a-uuid/ban',
      ]) {
        const res = await http().get(path).set('Authorization', as(admin));
        expect([path, res.status, errorOf(res).code]).toEqual([
          path,
          400,
          'VALIDATION_FAILED',
        ]);
      }
    });
  });

  describe('POST /v1/customer/reports', () => {
    it('makes a listing report with 201, then answers the same open report with 200', async () => {
      const owner = await seller('mod-rep-seller');
      const buyer = await customer('mod-rep-buyer');
      const { id: listingId } = await listing(owner);

      const first = await report(
        buyer,
        'listing',
        listingId,
        'fraud',
        '  سعر وهمي  ',
      ).expect(201);
      const again = await report(buyer, 'listing', listingId, 'other').expect(
        200,
      );

      expect(first.body).toEqual({
        id: anyString,
        number: anyNumber,
        targetType: 'listing',
        targetId: listingId,
        reason: 'fraud',
        status: 'open',
        createdAt: anyString,
      });
      expect(again.body).toEqual(first.body);
      const row = await prisma.feedReport.findUniqueOrThrow({
        where: { id: (first.body as CustomerReport).id },
      });
      expect(row).toMatchObject({
        reportedUserId: owner.userId,
        note: 'سعر وهمي',
        contextType: 'feed_listing',
        contextId: listingId,
      });
    });

    it('makes a new report once the first is closed', async () => {
      const owner = await seller('mod-rep-reopen-seller');
      const buyer = await customer('mod-rep-reopen-buyer');
      const { id: listingId } = await listing(owner);
      const first = await reported(buyer, 'listing', listingId);
      await act(first.id, { action: 'dismiss' }).expect(200);

      const second = await reported(buyer, 'listing', listingId);

      expect(second.id).not.toBe(first.id);
      expect(second.number).toBeGreaterThan(first.number);
    });

    it('reports a buy request against its owner and a conversation against the other participant', async () => {
      const owner = await seller('mod-rep-conv-seller');
      const buyer = await customer('mod-rep-conv-buyer');
      const { id: listingId } = await listing(owner);
      const { id: requestId } = await buyRequest(buyer);
      const conversationId = await conversation(buyer, listingId);

      const onRequest = await reported(owner, 'buy_request', requestId);
      const onChat = await reported(buyer, 'conversation', conversationId);

      expect(onChat).toMatchObject({
        targetType: 'conversation',
        targetId: conversationId,
        status: 'open',
      });
      await expect(detail(onRequest.id)).resolves.toMatchObject({
        reportedUser: { id: buyer.userId },
        context: { type: 'feed_buy_request', id: requestId },
      });
      await expect(detail(onChat.id)).resolves.toMatchObject({
        reporter: { id: buyer.userId },
        reportedUser: { id: owner.userId },
        context: { type: 'feed_listing', id: listingId, status: 'active' },
      });
    });

    it('answers 409 REPORT_OWN_CONTENT on the caller’s own listing or request', async () => {
      const owner = await seller('mod-rep-own');
      const { id: listingId } = await listing(owner);
      const { id: requestId } = await buyRequest(owner);

      for (const res of [
        await report(owner, 'listing', listingId),
        await report(owner, 'buy_request', requestId),
      ]) {
        expect(res.status).toBe(409);
        expect(errorOf(res).code).toBe('REPORT_OWN_CONTENT');
      }
    });

    it('answers 404 NOT_FOUND for a conversation the caller is not in, an unknown post or one out of browse', async () => {
      const owner = await seller('mod-rep-404-seller');
      const buyer = await customer('mod-rep-404-buyer');
      const stranger = await customer('mod-rep-404-stranger');
      const { id: listingId } = await listing(owner);
      const conversationId = await conversation(buyer, listingId);
      const { id: removedId } = await listing(owner);
      await http()
        .post(`/v1/admin/feed/listings/${removedId}/remove`)
        .set('Authorization', as(admin))
        .send({ reasonCode: 'duplicate' })
        .expect(200);

      for (const res of [
        await report(stranger, 'conversation', conversationId),
        await report(stranger, 'listing', randomUUID()),
        await report(stranger, 'buy_request', randomUUID()),
        await report(stranger, 'listing', removedId),
      ]) {
        expect(res.status).toBe(404);
        expect(errorOf(res).code).toBe('NOT_FOUND');
      }
    });

    it('answers FEATURE_DISABLED with feed off for a listing and with chat off for a conversation', async () => {
      const owner = await seller('mod-rep-flag-seller');
      const buyer = await customer('mod-rep-flag-buyer');
      const { id: listingId } = await listing(owner);
      const conversationId = await conversation(buyer, listingId);

      await setFlag('feed', false);
      const listingRes = await report(buyer, 'listing', listingId);
      await setFlag('feed', true);
      await setFlag('chat', false);
      const chatRes = await report(buyer, 'conversation', conversationId);
      const listingWithChatOff = await report(buyer, 'listing', listingId);

      expect([listingRes.status, listingRes.body]).toEqual([
        404,
        expect.objectContaining({
          code: 'FEATURE_DISABLED',
          details: { feature: 'feed' },
        }),
      ]);
      expect([chatRes.status, chatRes.body]).toEqual([
        404,
        expect.objectContaining({
          code: 'FEATURE_DISABLED',
          details: { feature: 'chat' },
        }),
      ]);
      expect(listingWithChatOff.status).toBe(201);
    });

    it('lets a banned customer report', async () => {
      const owner = await seller('mod-rep-banned-seller');
      const buyer = await customer('mod-rep-banned-buyer');
      const { id: listingId } = await listing(owner);
      await ban(buyer).expect(200);

      await report(buyer, 'listing', listingId).expect(201);
    });

    it('answers 400 VALIDATION_FAILED for a bad target type, id, reason or a long note', async () => {
      const buyer = await customer('mod-rep-invalid');

      const res = await http()
        .post('/v1/customer/reports')
        .set('Authorization', as(buyer))
        .send({
          targetType: 'user',
          targetId: 'nope',
          reason: 'spam',
          note: 'x'.repeat(501),
        });

      expect(res.status).toBe(400);
      expect(errorOf(res).code).toBe('VALIDATION_FAILED');
      expect(
        (errorOf(res).details as { field: string }[])
          .map((entry) => entry.field)
          .sort(),
      ).toEqual(['note', 'reason', 'targetId', 'targetType']);
    });
  });

  describe('the reports desk', () => {
    it('lists by status, target type, city and number, newest first', async () => {
      const owner = await seller('mod-desk-seller');
      const buyer = await customer('mod-desk-buyer');
      const { id: a } = await listing(owner);
      const { id: b } = await listing(owner);
      const older = await reported(buyer, 'listing', a);
      clock.advanceSeconds(1);
      const newer = await reported(buyer, 'listing', b);
      await act(older.id, { action: 'dismiss' }).expect(200);

      const open = await adminGet<Page<ReportDetail>>(
        '/v1/admin/feed/reports',
        { status: 'open', targetType: 'listing', city },
      );
      const closed = await adminGet<Page<ReportDetail>>(
        '/v1/admin/feed/reports',
        { status: 'closed', city },
      );
      const byNumber = await adminGet<Page<ReportDetail>>(
        '/v1/admin/feed/reports',
        { q: `#${newer.number}` },
      );
      const all = await adminGet<Page<ReportDetail>>('/v1/admin/feed/reports', {
        city,
      });

      expect(open.items.map((item) => item.id)).toContain(newer.id);
      expect(open.items.map((item) => item.id)).not.toContain(older.id);
      expect(closed.items.map((item) => item.id)).toContain(older.id);
      expect(byNumber.items.map((item) => item.id)).toEqual([newer.id]);
      const ids = all.items.map((item) => item.id);
      expect(ids.indexOf(newer.id)).toBeLessThan(ids.indexOf(older.id));
      expect(byNumber.items[0]).toMatchObject({
        number: newer.number,
        status: 'open',
        targetType: 'listing',
        reason: 'fraud',
        reporter: { id: buyer.userId },
        reportedUser: { id: owner.userId, feedBanned: false },
        context: { type: 'feed_listing', id: b, title: `برسيم ${tag}` },
      });
    });

    it('counts per target type and tab', async () => {
      const owner = await seller('mod-count-seller');
      const buyer = await customer('mod-count-buyer');
      const { id: listingId } = await listing(owner);
      const before = await adminGet<ReportCounts>(
        '/v1/admin/feed/reports/counts',
      );

      await reported(buyer, 'listing', listingId);
      const after = await adminGet<ReportCounts>(
        '/v1/admin/feed/reports/counts',
      );

      expect(Object.keys(after).sort()).toEqual([
        'buy_request',
        'conversation',
        'listing',
      ]);
      expect(after.listing).toEqual({
        ...before.listing,
        open: before.listing.open + 1,
      });
      expect(after.conversation).toEqual(before.conversation);
    });

    it('shows the detail with previousReports and allowedActions; an unknown id is NOT_FOUND', async () => {
      const owner = await seller('mod-detail-seller');
      const buyer = await customer('mod-detail-buyer');
      const { id: a } = await listing(owner);
      const { id: b } = await listing(owner);
      await reported(buyer, 'listing', a);
      clock.advanceSeconds(1);
      const second = await reported(buyer, 'listing', b, 'offensive_content');

      const shown = await detail(second.id);
      const missing = await http()
        .get(`/v1/admin/feed/reports/${randomUUID()}`)
        .set('Authorization', as(admin));

      expect(shown).toMatchObject({
        id: second.id,
        number: second.number,
        status: 'open',
        targetType: 'listing',
        targetId: b,
        reason: 'offensive_content',
        note: null,
        previousReports: 1,
        actions: [],
        allowedActions: ['remove_content', 'warn', 'ban', 'dismiss'],
        closedAt: null,
        context: { type: 'feed_listing', id: b, status: 'active' },
      });
      expect([missing.status, errorOf(missing).code]).toEqual([
        404,
        'NOT_FOUND',
      ]);
    });

    it('refuses a bad status or q filter', async () => {
      const res = await http()
        .get('/v1/admin/feed/reports')
        .query({ status: 'actioned', q: 'x'.repeat(101) })
        .set('Authorization', as(admin));

      expect(res.status).toBe(400);
      expect(
        (errorOf(res).details as { field: string }[])
          .map((entry) => entry.field)
          .sort(),
      ).toEqual(['q', 'status']);
    });
  });

  describe('POST /v1/admin/feed/reports/:id/actions', () => {
    it('remove_content removes the post and closes only the owner’s other open reports on it', async () => {
      const owner = await seller('mod-rm-seller');
      const buyer = await customer('mod-rm-buyer');
      const other = await customer('mod-rm-other');
      const { id: listingId } = await listing(owner);
      const conversationId = await conversation(buyer, listingId);
      const acted = await reported(buyer, 'listing', listingId);
      const chatAboutOwner = await reported(
        buyer,
        'conversation',
        conversationId,
      );
      const sameListing = await reported(other, 'listing', listingId);
      const harassment = await reported(
        owner,
        'conversation',
        conversationId,
        'harassment',
      );

      const res = await act(acted.id, {
        action: 'remove_content',
        reasonCode: 'fraud',
        note: null,
      }).expect(200);

      const body = res.body as ReportDetail;
      expect(body).toMatchObject({
        status: 'in_review',
        context: { id: listingId, status: 'removed' },
        actions: [
          { action: 'remove_content', by: { id: admin.userId }, note: null },
        ],
        allowedActions: ['warn', 'ban', 'close'],
        closedAt: null,
      });
      expect(body).toEqual(await detail(acted.id));
      for (const id of [chatAboutOwner.id, sameListing.id]) {
        const closed = await detail(id);
        expect(closed.status).toBe('actioned');
        expect(closed.closedAt).not.toBeNull();
        expect(closed.allowedActions).toEqual([]);
        expect(closed.actions).toEqual([
          {
            action: 'closed_by_cascade',
            note: `remove #${acted.number}`,
            at: anyString,
            by: null,
          },
        ]);
      }
      const stays = await detail(harassment.id);
      expect(stays.status).toBe('open');
      expect(stays.actions).toEqual([]);
      await expect(
        prisma.feedListing.findUniqueOrThrow({ where: { id: listingId } }),
      ).resolves.toMatchObject({
        status: 'removed',
        removedReasonCode: 'fraud',
        removedBy: admin.userId,
      });
      expect(await notices(owner.userId, 'feed_listing_removed')).toBe(1);
      const cascades = await prisma.feedModerationActionLog.findMany({
        where: {
          action: 'closed_by_cascade',
          reportId: { in: [chatAboutOwner.id, sameListing.id] },
        },
        select: { id: true },
      });
      expect(cascades).toHaveLength(2);
      await expect(
        prisma.outboxEvent.count({
          where: {
            sourceKey: {
              in: cascades.map((row) => `feed-moderation:${row.id}`),
            },
          },
        }),
      ).resolves.toBe(0);
      await expect(
        prisma.auditLog.findFirst({
          where: { action: 'feed.listing.removed', entityId: listingId },
          select: { metadata: true },
        }),
      ).resolves.toMatchObject({ metadata: { reportId: acted.id } });
    });

    it('refuses remove_content on a seller’s conversation report against the buyer, and leaves it out of allowedActions', async () => {
      const owner = await seller('mod-rm-own-seller');
      const buyer = await customer('mod-rm-own-buyer');
      const { id: listingId } = await listing(owner);
      const conversationId = await conversation(buyer, listingId);
      const againstBuyer = await reported(
        owner,
        'conversation',
        conversationId,
        'harassment',
      );

      const shown = await detail(againstBuyer.id);
      const res = await act(againstBuyer.id, {
        action: 'remove_content',
        reasonCode: 'fraud',
      });

      expect(shown.allowedActions).toEqual(['warn', 'ban', 'dismiss']);
      expect([res.status, res.body]).toEqual([
        409,
        expect.objectContaining({
          code: 'REPORT_ACTION_NOT_ALLOWED',
          details: { status: 'open', action: 'remove_content' },
        }),
      ]);
      await expect(
        prisma.feedListing.findUniqueOrThrow({ where: { id: listingId } }),
      ).resolves.toMatchObject({ status: 'active' });
    });

    it('warns once with feed_warning, then closes the in-review report', async () => {
      const owner = await seller('mod-warn-seller');
      const buyer = await customer('mod-warn-buyer');
      const { id: listingId } = await listing(owner);
      const made = await reported(buyer, 'listing', listingId);

      const warned = (
        await act(made.id, { action: 'warn', note: 'تنبيه أول' }).expect(200)
      ).body as ReportDetail;
      const again = await act(made.id, { action: 'warn' });
      const closed = (await act(made.id, { action: 'close' }).expect(200))
        .body as ReportDetail;

      expect(warned).toMatchObject({
        status: 'in_review',
        actions: [{ action: 'warn', note: 'تنبيه أول' }],
        allowedActions: ['remove_content', 'ban', 'close'],
      });
      expect([again.status, again.body]).toEqual([
        409,
        expect.objectContaining({
          code: 'REPORT_ACTION_NOT_ALLOWED',
          details: { status: 'in_review', action: 'warn' },
        }),
      ]);
      expect(await notices(owner.userId, 'feed_warning')).toBe(1);
      expect(closed).toMatchObject({
        status: 'actioned',
        allowedActions: [],
        actions: [{ action: 'warn' }, { action: 'close' }],
      });
      expect(closed.closedAt).not.toBeNull();
      await expect(
        prisma.auditLog.count({
          where: {
            entityId: made.id,
            action: { in: ['feed.report.warned', 'feed.report.closed'] },
          },
        }),
      ).resolves.toBe(2);
    });

    it('bans the reported user and closes every other open report against them', async () => {
      const owner = await seller('mod-ban-seller');
      const buyer = await customer('mod-ban-buyer');
      const other = await customer('mod-ban-other');
      const { id: a } = await listing(owner);
      const { id: b } = await listing(owner);
      const { id: requestId } = await buyRequest(owner);
      const acted = await reported(buyer, 'listing', a);
      const onOtherListing = await reported(other, 'listing', b);
      const onRequest = await reported(other, 'buy_request', requestId);

      const res = await act(acted.id, {
        action: 'ban',
        note: 'احتيال متكرر',
      }).expect(200);

      expect(res.body).toMatchObject({
        status: 'actioned',
        reportedUser: { id: owner.userId, feedBanned: true },
        actions: [{ action: 'ban', note: 'احتيال متكرر' }],
        allowedActions: [],
      });
      for (const id of [onOtherListing.id, onRequest.id]) {
        const closed = await detail(id);
        expect(closed.status).toBe('actioned');
        expect(closed.actions).toEqual([
          {
            action: 'closed_by_cascade',
            note: `ban #${acted.number}`,
            at: anyString,
            by: null,
          },
        ]);
      }
      await expect(
        adminGet<BanState>(`/v1/admin/feed/users/${owner.userId}/ban`),
      ).resolves.toMatchObject({
        id: owner.userId,
        feedBanned: true,
        feedBanReason: 'احتيال متكرر',
        bannedBy: { id: admin.userId },
        reportId: acted.id,
      });
      expect(await notices(owner.userId, 'feed_banned')).toBe(1);
    });

    it('dismisses an open report; every action on a closed report is 409', async () => {
      const owner = await seller('mod-dismiss-seller');
      const buyer = await customer('mod-dismiss-buyer');
      const { id: listingId } = await listing(owner);
      const made = await reported(buyer, 'listing', listingId);

      const dismissed = (await act(made.id, { action: 'dismiss' }).expect(200))
        .body as ReportDetail;

      expect(dismissed).toMatchObject({
        status: 'dismissed',
        allowedActions: [],
        actions: [{ action: 'dismiss', by: { id: admin.userId } }],
      });
      expect(dismissed.closedAt).not.toBeNull();
      for (const body of [
        { action: 'remove_content', reasonCode: 'fraud' },
        { action: 'warn' },
        { action: 'ban', note: 'سبب' },
        { action: 'close' },
        { action: 'dismiss' },
      ]) {
        const res = await act(made.id, body);
        expect([res.status, res.body]).toEqual([
          409,
          expect.objectContaining({
            code: 'REPORT_ACTION_NOT_ALLOWED',
            details: { status: 'dismissed', action: body.action },
          }),
        ]);
      }
      await expect(
        prisma.feedListing.findUniqueOrThrow({ where: { id: listingId } }),
      ).resolves.toMatchObject({ status: 'active' });
      await expect(
        prisma.user.findUniqueOrThrow({ where: { id: owner.userId } }),
      ).resolves.toMatchObject({ feedBanned: false });
    });

    it('refuses close on an open report and dismiss on an in-review one', async () => {
      const owner = await seller('mod-close-seller');
      const buyer = await customer('mod-close-buyer');
      const { id: listingId } = await listing(owner);
      const made = await reported(buyer, 'listing', listingId);

      const close = await act(made.id, { action: 'close' });
      await act(made.id, { action: 'warn' }).expect(200);
      const dismiss = await act(made.id, { action: 'dismiss' });

      expect(errorOf(close)).toMatchObject({
        code: 'REPORT_ACTION_NOT_ALLOWED',
        details: { status: 'open', action: 'close' },
      });
      expect(errorOf(dismiss)).toMatchObject({
        code: 'REPORT_ACTION_NOT_ALLOWED',
        details: { status: 'in_review', action: 'dismiss' },
      });
    });

    it('answers VALIDATION_FAILED for a bad action body, NOT_FOUND for an unknown report', async () => {
      const owner = await seller('mod-act-invalid-seller');
      const buyer = await customer('mod-act-invalid-buyer');
      const { id: listingId } = await listing(owner);
      const made = await reported(buyer, 'listing', listingId);

      for (const [body, field] of [
        [{ action: 'remove_content' }, 'reasonCode'],
        [{ action: 'remove_content', reasonCode: 'other' }, 'note'],
        [{ action: 'ban' }, 'note'],
        [{ action: 'warn', reasonCode: 'fraud' }, 'reasonCode'],
        [{ action: 'delete' }, 'action'],
      ] as const) {
        const res = await act(made.id, body);
        expect([JSON.stringify(body), res.status, res.body]).toEqual([
          JSON.stringify(body),
          400,
          expect.objectContaining({
            code: 'VALIDATION_FAILED',
            details: [expect.objectContaining({ field })],
          }),
        ]);
      }
      const missing = await act(randomUUID(), { action: 'dismiss' });
      expect([missing.status, errorOf(missing).code]).toEqual([
        404,
        'NOT_FOUND',
      ]);
      await expect(detail(made.id)).resolves.toMatchObject({ status: 'open' });
    });
  });

  describe('GET /v1/admin/feed/reports/:id/transcript', () => {
    it('reads the messages up to the report, oldest first, with an audit row per page', async () => {
      const owner = await seller('mod-tr-seller');
      const buyer = await customer('mod-tr-buyer');
      const { id: listingId } = await listing(owner);
      const conversationId = await conversation(buyer, listingId);
      await send(buyer, conversationId, 'السلام عليكم').expect(200);
      clock.advanceSeconds(1);
      await send(owner, conversationId, 'حوّل العربون أولًا').expect(200);
      clock.advanceSeconds(1);
      const made = await reported(buyer, 'conversation', conversationId);
      clock.advanceSeconds(1);
      await send(owner, conversationId, 'بعد البلاغ').expect(200);

      const first = (await transcript(made.id, { limit: 1 }).expect(200))
        .body as Transcript;
      const second = (
        await transcript(made.id, {
          limit: 1,
          cursor: first.nextCursor ?? '',
        }).expect(200)
      ).body as Transcript;

      expect(first).toMatchObject({
        conversationId,
        items: [{ senderId: buyer.userId, type: 'text', body: 'السلام عليكم' }],
      });
      expect(first.participants.map((p) => p.id).sort()).toEqual(
        [buyer.userId, owner.userId].sort(),
      );
      expect(first.nextCursor).not.toBeNull();
      expect(second.items).toMatchObject([
        { senderId: owner.userId, body: 'حوّل العربون أولًا' },
      ]);
      expect(second.nextCursor).toBeNull();
      const audits = await prisma.auditLog.findMany({
        where: {
          action: 'feed.conversation.transcript_viewed',
          entityId: conversationId,
        },
        orderBy: { createdAt: 'asc' },
        select: { actorId: true, entityLabel: true, metadata: true },
      });
      expect(audits).toEqual([
        {
          actorId: admin.userId,
          entityLabel: `#${made.number}`,
          metadata: {
            reportId: made.id,
            reportNumber: made.number,
            cursor: null,
          },
        },
        {
          actorId: admin.userId,
          entityLabel: `#${made.number}`,
          metadata: {
            reportId: made.id,
            reportNumber: made.number,
            cursor: first.nextCursor,
          },
        },
      ]);
    });

    it('shows the transcript view in the audit log with the address and the report number', async () => {
      const owner = await seller('mod-tr-audit-seller');
      const buyer = await customer('mod-tr-audit-buyer');
      const { id: listingId } = await listing(owner);
      const conversationId = await conversation(buyer, listingId);
      const made = await reported(buyer, 'conversation', conversationId);

      await transcript(made.id).expect(200);

      const entry = await auditDetail(
        'feed.conversation.transcript_viewed',
        conversationId,
      );
      expect(entry.ip).not.toBeNull();
      expect(entry.after).toEqual([
        {
          key: 'reportNumber',
          label: 'Report number',
          value: `#${made.number}`,
        },
      ]);
    });

    it('reads a closed report’s transcript too', async () => {
      const owner = await seller('mod-tr-closed-seller');
      const buyer = await customer('mod-tr-closed-buyer');
      const { id: listingId } = await listing(owner);
      const conversationId = await conversation(buyer, listingId);
      await send(buyer, conversationId, 'مرحبا').expect(200);
      clock.advanceSeconds(1);
      const made = await reported(buyer, 'conversation', conversationId);
      await act(made.id, { action: 'dismiss' }).expect(200);

      const page = (await transcript(made.id).expect(200)).body as Transcript;

      expect(page.items.map((item) => item.body)).toEqual(['مرحبا']);
    });

    it('answers NOT_FOUND for a listing report or an unknown report, and FEATURE_DISABLED with chat off', async () => {
      const owner = await seller('mod-tr-404-seller');
      const buyer = await customer('mod-tr-404-buyer');
      const { id: listingId } = await listing(owner);
      const conversationId = await conversation(buyer, listingId);
      const onListing = await reported(buyer, 'listing', listingId);
      const onChat = await reported(buyer, 'conversation', conversationId);

      const listingRes = await transcript(onListing.id);
      const unknown = await transcript(randomUUID());
      await setFlag('chat', false);
      const chatOff = await transcript(onChat.id);
      const queueWithChatOff = await http()
        .get('/v1/admin/feed/reports')
        .query({ targetType: 'conversation', city })
        .set('Authorization', as(admin));

      expect([listingRes.status, errorOf(listingRes).code]).toEqual([
        404,
        'NOT_FOUND',
      ]);
      expect([unknown.status, errorOf(unknown).code]).toEqual([
        404,
        'NOT_FOUND',
      ]);
      expect([chatOff.status, chatOff.body]).toEqual([
        404,
        expect.objectContaining({
          code: 'FEATURE_DISABLED',
          details: { feature: 'chat' },
        }),
      ]);
      expect(queueWithChatOff.status).toBe(200);
      expect(
        (queueWithChatOff.body as Page<{ id: string }>).items.map(
          (item) => item.id,
        ),
      ).toContain(onChat.id);
      await expect(
        prisma.auditLog.count({
          where: {
            action: 'feed.conversation.transcript_viewed',
            entityId: conversationId,
          },
        }),
      ).resolves.toBe(0);
    });
  });

  describe('feed bans', () => {
    it('bans with a reason, lists the banned user, refuses a second ban, and unbans', async () => {
      const user = await seller('mod-ban-direct');

      const banned = (await ban(user).expect(200)).body as BanState;
      const twice = await ban(user);
      const list = await adminGet<Page<BanState>>(
        '/v1/admin/feed/banned-users',
        { q: user.phone },
      );
      const unbanned = (await unban(user).expect(200)).body as BanState;
      const again = await unban(user);

      expect(banned).toMatchObject({
        id: user.userId,
        phone: user.phone,
        isFeedSeller: true,
        feedBanned: true,
        feedBanReason: 'احتيال متكرر',
        bannedBy: { id: admin.userId },
        reportId: null,
      });
      expect(banned.feedBannedAt).not.toBeNull();
      expect([twice.status, twice.body]).toEqual([
        409,
        expect.objectContaining({
          code: 'FEED_BAN_UNCHANGED',
          details: { feedBanned: true },
        }),
      ]);
      expect(list.items).toEqual([banned]);
      expect(unbanned).toMatchObject({
        id: user.userId,
        feedBanned: false,
        feedBannedAt: null,
        feedBanReason: null,
        bannedBy: null,
        reportId: null,
      });
      await expect(
        adminGet<BanState>(`/v1/admin/feed/users/${user.userId}/ban`),
      ).resolves.toEqual(unbanned);
      expect([again.status, again.body]).toEqual([
        409,
        expect.objectContaining({
          code: 'FEED_BAN_UNCHANGED',
          details: { feedBanned: false },
        }),
      ]);
      expect(await notices(user.userId, 'feed_banned')).toBe(1);
      expect(await notices(user.userId, 'feed_unbanned')).toBe(1);
    });

    it('shows a ban and an unban in the audit log with the address and the reason', async () => {
      const user = await seller('mod-ban-audit');

      await ban(user).expect(200);
      const banned = await auditDetail('feed.user.banned', user.userId);
      await unban(user).expect(200);
      const unbanned = await auditDetail('feed.user.unbanned', user.userId);

      expect(banned.ip).not.toBeNull();
      expect(banned.after).toEqual([
        { key: 'reason', label: 'Reason', value: 'احتيال متكرر' },
      ]);
      expect(unbanned.ip).not.toBeNull();
      expect([unbanned.before, unbanned.after]).toEqual([
        [{ key: 'reason', label: 'Reason', value: 'احتيال متكرر' }],
        [{ key: 'reason', label: 'Reason', value: null }],
      ]);
    });

    it('answers NOT_FOUND for an unknown user or one who is not a customer, VALIDATION_FAILED without a reason', async () => {
      const user = await customer('mod-ban-invalid');

      const unknown = await http()
        .post(`/v1/admin/feed/users/${randomUUID()}/ban`)
        .set('Authorization', as(admin))
        .send({ reason: 'سبب' });
      const staff = await http()
        .get(`/v1/admin/feed/users/${admin.userId}/ban`)
        .set('Authorization', as(admin));
      const empty = await ban(user, '   ');
      const long = await ban(user, 'x'.repeat(501));

      expect([unknown.status, errorOf(unknown).code]).toEqual([
        404,
        'NOT_FOUND',
      ]);
      expect([staff.status, errorOf(staff).code]).toEqual([404, 'NOT_FOUND']);
      for (const res of [empty, long]) {
        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({
          code: 'VALIDATION_FAILED',
          details: [expect.objectContaining({ field: 'reason' })],
        });
      }
    });

    it('a banned buyer gets their existing conversation back but can’t open a new one', async () => {
      const owner = await seller('mod-ban-reopen');
      const buyer = await customer('mod-ban-reopen-buyer');
      const { id: listingId } = await listing(owner);
      const { id: otherListingId } = await listing(owner);
      const conversationId = await conversation(buyer, listingId);

      await ban(buyer).expect(200);

      const again = await open(buyer, listingId);
      expect([again.status, (again.body as { id: string }).id]).toEqual([
        200,
        conversationId,
      ]);
      const fresh = await open(buyer, otherListingId);
      expect([fresh.status, errorOf(fresh).code]).toEqual([403, 'FEED_BANNED']);
      await unban(buyer).expect(200);
    });

    it('a banned seller reads /me as banned, can’t post, ask, open or send, and leaves browse until the unban', async () => {
      const owner = await seller('mod-ban-effects');
      const buyer = await customer('mod-ban-effects-buyer');
      const otherSeller = await seller('mod-ban-effects-other');
      const here = `مدينة ${randomUUID().slice(0, 8)}`;
      const { id: listingId } = await listing(owner, { city: here });
      const { id: requestId } = await buyRequest(owner, here);
      const { id: otherListingId } = await listing(otherSeller);
      const conversationId = await conversation(buyer, listingId);
      const imageId = await journey.uploadedFile(
        owner,
        'customer',
        'feed.listing-image',
        'png',
      );
      const countsBefore = await adminGet<ListingCounts>(
        '/v1/admin/feed/listings/counts',
      );

      await ban(owner).expect(200);

      const me = (
        await http()
          .get('/v1/customer/feed/me')
          .set('Authorization', as(owner))
          .expect(200)
      ).body as { feedBanned: boolean; sellerStatus: string };
      expect(me).toMatchObject({ feedBanned: true, sellerStatus: 'banned' });
      for (const res of [
        await http()
          .post('/v1/customer/feed/my/listings')
          .set('Authorization', as(owner))
          .set('Idempotency-Key', randomUUID())
          .send({
            typeId: alfalfaId,
            title: 'برسيم حجازي درجة أولى',
            description: 'برسيم نظيف.',
            quantity: 120,
            minOrderQuantity: 10,
            unit: 'bale',
            unitWeightKg: 20,
            priceHalalasPerUnit: 3800,
            city,
            location: { latitude: 24.1556, longitude: 47.3346 },
            imageMediaIds: [imageId],
            deliveryAvailable: false,
          }),
        await http()
          .post('/v1/customer/feed/my/buy-requests')
          .set('Authorization', as(owner))
          .set('Idempotency-Key', randomUUID())
          .send({
            typeId: alfalfaId,
            quantity: 5,
            unit: 'ton',
            city,
            location: { latitude: 24.71364, longitude: 46.67535 },
            notes: 'برسيم',
          }),
        await open(owner, otherListingId),
        await send(owner, conversationId, 'رسالة وأنا موقوف'),
      ]) {
        expect([res.status, errorOf(res).code]).toEqual([403, 'FEED_BANNED']);
      }
      expect(await browseIds('/v1/public/feed/listings', here)).not.toContain(
        listingId,
      );
      expect(
        await browseIds('/v1/public/feed/buy-requests', here),
      ).not.toContain(requestId);
      const bannedSellers = await adminGet<Page<AdminPost>>(
        '/v1/admin/feed/listings',
        { sellerBanned: true, city: here },
      );
      expect(bannedSellers.items.map((item) => item.id)).toEqual([listingId]);
      expect(bannedSellers.items[0]?.seller).toMatchObject({
        id: owner.userId,
        feedBanned: true,
      });
      const group = await adminGet<Page<AdminPost>>('/v1/admin/feed/listings', {
        group: 'removed_or_banned',
        city: here,
      });
      expect(group.items.map((item) => item.id)).toContain(listingId);
      const ownerBanned = await adminGet<Page<AdminPost>>(
        '/v1/admin/feed/buy-requests',
        { ownerBanned: true, city: here },
      );
      expect(ownerBanned.items.map((item) => item.id)).toEqual([requestId]);
      const countsAfter = await adminGet<ListingCounts>(
        '/v1/admin/feed/listings/counts',
      );
      expect(countsAfter.removedOrBanned).toBe(
        countsBefore.removedOrBanned + 1,
      );

      await unban(owner).expect(200);

      expect(await browseIds('/v1/public/feed/listings', here)).toContain(
        listingId,
      );
      expect(await browseIds('/v1/public/feed/buy-requests', here)).toContain(
        requestId,
      );
      await send(owner, conversationId, 'رجعت').expect(200);
    });

    it('lets the other participant still send to a banned user', async () => {
      const owner = await seller('mod-ban-other-side');
      const buyer = await customer('mod-ban-other-side-buyer');
      const { id: listingId } = await listing(owner);
      const conversationId = await conversation(buyer, listingId);
      await ban(owner).expect(200);

      await send(buyer, conversationId, 'هل الإعلان متاح؟').expect(200);
    });

    it('answers FEED_BANNED, not FEED_SELLER_REQUIRED, to a banned customer who is not a seller posting a listing', async () => {
      const user = await customer('mod-ban-non-seller');
      const imageId = await journey.uploadedFile(
        user,
        'customer',
        'feed.listing-image',
        'png',
      );
      await ban(user).expect(200);

      const res = await http()
        .post('/v1/customer/feed/my/listings')
        .set('Authorization', as(user))
        .set('Idempotency-Key', randomUUID())
        .send({
          typeId: alfalfaId,
          title: 'برسيم حجازي درجة أولى',
          quantity: 120,
          unit: 'bale',
          unitWeightKg: 20,
          priceHalalasPerUnit: 3800,
          city,
          location: { latitude: 24.1556, longitude: 47.3346 },
          imageMediaIds: [imageId],
          deliveryAvailable: false,
        });

      expect([res.status, errorOf(res).code]).toEqual([403, 'FEED_BANNED']);
    });
  });

  describe('seller applications', () => {
    const apply = async (user: TestUser, businessName: string) =>
      (
        await http()
          .post('/v1/customer/feed/seller-applications')
          .set('Authorization', as(user))
          .send({
            businessName,
            crNumber: '1010123456',
            city: 'الخرج',
            typeIds: [alfalfaId],
            notes: null,
          })
          .expect(201)
      ).body as { id: string };
    const decide = (id: string, verb: string, body: object = {}) =>
      http()
        .post(`/v1/admin/feed/seller-applications/${id}/${verb}`)
        .set('Authorization', as(admin))
        .send(body);

    it('lists pending applications, shows one, and approves it once', async () => {
      const user = await customer('mod-app-approve');
      const name = `متقدم ${tag}`;
      const { id } = await apply(user, name);

      const list = await adminGet<Page<Application>>(
        '/v1/admin/feed/seller-applications',
        { status: 'pending', q: name },
      );
      const shown = await adminGet<Application>(
        `/v1/admin/feed/seller-applications/${id}`,
      );
      const approved = (await decide(id, 'approve').expect(200))
        .body as Application;
      const again = await decide(id, 'approve');

      expect(list.items).toEqual([shown]);
      expect(shown).toMatchObject({
        id,
        status: 'pending',
        applicant: { id: user.userId, phone: user.phone, isFeedSeller: false },
        businessName: name,
        document: null,
        decidedAt: null,
        decidedBy: null,
        allowedActions: ['approve', 'reject'],
      });
      expect(approved).toMatchObject({
        status: 'approved',
        applicant: { isFeedSeller: true },
        decidedBy: { id: admin.userId },
        allowedActions: [],
      });
      expect(approved).toEqual(
        await adminGet<Application>(`/v1/admin/feed/seller-applications/${id}`),
      );
      expect([again.status, again.body]).toEqual([
        409,
        expect.objectContaining({
          code: 'SELLER_APPLICATION_NOT_PENDING',
          details: { status: 'approved' },
        }),
      ]);
      expect(await notices(user.userId, 'feed_seller_approved')).toBe(1);
    });

    it('rejects with a reason code; other needs a note; a decided one is NOT_PENDING', async () => {
      const user = await customer('mod-app-reject');
      const { id } = await apply(user, `مرفوض ${tag}`);

      const noNote = await decide(id, 'reject', { reasonCode: 'other' });
      const badCode = await decide(id, 'reject', { reasonCode: 'spam' });
      const rejected = (
        await decide(id, 'reject', {
          reasonCode: 'incomplete_info',
          note: 'صورة السجل غير واضحة',
        }).expect(200)
      ).body as Application;
      const approve = await decide(id, 'approve');
      const list = await adminGet<Page<Application>>(
        '/v1/admin/feed/seller-applications',
        { status: 'rejected', q: `مرفوض ${tag}` },
      );

      expect(noNote.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [expect.objectContaining({ field: 'note' })],
      });
      expect(badCode.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [expect.objectContaining({ field: 'reasonCode' })],
      });
      expect([noNote.status, badCode.status]).toEqual([400, 400]);
      expect(rejected).toMatchObject({
        status: 'rejected',
        rejectionReasonCode: 'incomplete_info',
        rejectionNote: 'صورة السجل غير واضحة',
        applicant: { isFeedSeller: false },
        allowedActions: [],
      });
      expect([approve.status, approve.body]).toEqual([
        409,
        expect.objectContaining({
          code: 'SELLER_APPLICATION_NOT_PENDING',
          details: { status: 'rejected' },
        }),
      ]);
      expect(list.items.map((item) => item.id)).toEqual([id]);
      expect(await notices(user.userId, 'feed_seller_rejected')).toBe(1);
    });

    it('counts the applications per status, whatever the filters', async () => {
      const counts = () =>
        adminGet<Record<string, number>>(
          '/v1/admin/feed/seller-applications/counts',
        );
      const before = await counts();
      const pending = await customer('mod-app-count-pending');
      const approved = await customer('mod-app-count-approved');
      const rejected = await customer('mod-app-count-rejected');
      await apply(pending, `عدّ معلق ${tag}`);
      const { id: approveId } = await apply(approved, `عدّ مقبول ${tag}`);
      const { id: rejectId } = await apply(rejected, `عدّ مرفوض ${tag}`);
      await decide(approveId, 'approve').expect(200);
      await decide(rejectId, 'reject', {
        reasonCode: 'incomplete_info',
      }).expect(200);

      const after = await counts();

      expect(Object.keys(after).sort()).toEqual([
        'approved',
        'pending',
        'rejected',
      ]);
      expect(after).toEqual({
        pending: (before.pending ?? 0) + 1,
        approved: (before.approved ?? 0) + 1,
        rejected: (before.rejected ?? 0) + 1,
      });
    });

    it('answers NOT_FOUND for an unknown application and VALIDATION_FAILED for a bad filter', async () => {
      const missing = await http()
        .get(`/v1/admin/feed/seller-applications/${randomUUID()}`)
        .set('Authorization', as(admin));
      const approve = await decide(randomUUID(), 'approve');
      const filter = await http()
        .get('/v1/admin/feed/seller-applications')
        .query({ status: 'banned' })
        .set('Authorization', as(admin));

      expect([missing.status, errorOf(missing).code]).toEqual([
        404,
        'NOT_FOUND',
      ]);
      expect([approve.status, errorOf(approve).code]).toEqual([
        404,
        'NOT_FOUND',
      ]);
      expect(filter.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [expect.objectContaining({ field: 'status' })],
      });
    });
  });

  describe('listings and buy requests desk', () => {
    const postAction = (kind: string, id: string, verb: string, body = {}) =>
      http()
        .post(`/v1/admin/feed/${kind}/${id}/${verb}`)
        .set('Authorization', as(admin))
        .send(body);

    it('lists listings with filters and counts, with the reported badge', async () => {
      const owner = await seller('mod-desk-listings');
      const buyer = await customer('mod-desk-listings-buyer');
      const countsBefore = await adminGet<ListingCounts>(
        '/v1/admin/feed/listings/counts',
      );
      const here = `مدينة ${randomUUID().slice(0, 8)}`;
      const { id: active } = await listing(owner, { city: here });
      const { id: paused } = await listing(owner, {
        status: 'paused',
        city: here,
      });
      await reported(buyer, 'listing', active);

      const reportedPage = await adminGet<Page<AdminPost>>(
        '/v1/admin/feed/listings',
        { reported: true, city: here },
      );
      const pausedPage = await adminGet<Page<AdminPost>>(
        '/v1/admin/feed/listings',
        { status: 'paused', city: here },
      );
      const both = await adminGet<Page<AdminPost>>('/v1/admin/feed/listings', {
        status: 'active,paused',
        city: here,
      });
      const day = RiyadhCalendar.dateOf(
        new Date(both.items[0]?.createdAt ?? 0),
      );
      const today = await adminGet<Page<AdminPost>>('/v1/admin/feed/listings', {
        city: here,
        from: day,
        to: day,
      });
      const before = await adminGet<Page<AdminPost>>(
        '/v1/admin/feed/listings',
        { city: here, to: RiyadhCalendar.addDays(day, -1) },
      );
      const countsAfter = await adminGet<ListingCounts>(
        '/v1/admin/feed/listings/counts',
      );

      expect(reportedPage.items.map((item) => item.id)).toEqual([active]);
      expect(reportedPage.items[0]).toMatchObject({
        status: 'active',
        openReports: 1,
        removedAt: null,
        removedReasonCode: null,
        removedNote: null,
        seller: { id: owner.userId, feedBanned: false },
      });
      expect(pausedPage.items.map((item) => item.id)).toEqual([paused]);
      expect(both.items.map((item) => item.id)).toEqual([paused, active]);
      expect(today.items.map((item) => item.id).sort()).toEqual(
        [active, paused].sort(),
      );
      expect(before.items).toEqual([]);
      expect(countsAfter).toEqual({
        ...countsBefore,
        reported: countsBefore.reported + 1,
        published: countsBefore.published + 2,
        active: countsBefore.active + 1,
        paused: countsBefore.paused + 1,
      });
    });

    it('removes a listing with a reason, closes its owner’s reports, refuses a second remove, and restores it', async () => {
      const owner = await seller('mod-desk-remove');
      const buyer = await customer('mod-desk-remove-buyer');
      const { id } = await listing(owner);
      const made = await reported(buyer, 'listing', id);
      // Reported while active (a paused post is out of browse: NOT_FOUND), then paused.
      await prisma.feedListing.update({
        where: { id },
        data: { status: 'paused' },
      });

      const noNote = await postAction('listings', id, 'remove', {
        reasonCode: 'other',
      });
      const badCode = await postAction('listings', id, 'remove', {
        reasonCode: 'spam',
      });
      const removed = (
        await postAction('listings', id, 'remove', {
          reasonCode: 'misleading',
          note: 'السعر لا يطابق الوصف',
        }).expect(200)
      ).body as AdminPost;
      const twice = await postAction('listings', id, 'remove', {
        reasonCode: 'duplicate',
      });
      const restored = (await postAction('listings', id, 'restore').expect(200))
        .body as AdminPost;
      const restoreAgain = await postAction('listings', id, 'restore');

      for (const [res, field] of [
        [noNote, 'note'],
        [badCode, 'reasonCode'],
      ] as const) {
        expect([res.status, res.body]).toEqual([
          400,
          expect.objectContaining({
            code: 'VALIDATION_FAILED',
            details: [expect.objectContaining({ field })],
          }),
        ]);
      }
      expect(removed).toMatchObject({
        id,
        status: 'removed',
        removedReasonCode: 'misleading',
        removedNote: 'السعر لا يطابق الوصف',
        removedBy: { id: admin.userId },
        seller: { id: owner.userId, phone: owner.phone },
        openReports: 0,
        reports: [{ id: made.id, targetType: 'listing', status: 'actioned' }],
        allowedActions: ['restore'],
      });
      expect([twice.status, twice.body]).toEqual([
        409,
        expect.objectContaining({
          code: 'LISTING_ACTION_NOT_ALLOWED',
          details: { status: 'removed', action: 'remove' },
        }),
      ]);
      const closed = await detail(made.id);
      expect(closed.actions).toEqual([
        {
          action: 'closed_by_cascade',
          note: 'remove',
          at: anyString,
          by: null,
        },
      ]);
      expect(restored).toMatchObject({
        status: 'active',
        removedAt: null,
        removedReasonCode: null,
        removedNote: null,
        removedBy: null,
        allowedActions: ['remove'],
      });
      expect(restored).toEqual(
        await adminGet<AdminPost>(`/v1/admin/feed/listings/${id}`),
      );
      expect(closed.status).toBe('actioned');
      expect([restoreAgain.status, restoreAgain.body]).toEqual([
        409,
        expect.objectContaining({
          code: 'LISTING_ACTION_NOT_ALLOWED',
          details: { status: 'active', action: 'restore' },
        }),
      ]);
      expect(await notices(owner.userId, 'feed_listing_removed')).toBe(1);
      expect(await notices(owner.userId, 'feed_listing_restored')).toBe(1);
      await expect(detail(made.id)).resolves.toMatchObject({
        status: 'actioned',
      });
    });

    it('restores a listing past its expiresAt as expired; an unknown listing is NOT_FOUND', async () => {
      const owner = await seller('mod-desk-expired');
      const { id } = await listing(owner);
      await postAction('listings', id, 'remove', {
        reasonCode: 'duplicate',
      }).expect(200);
      await prisma.feedListing.update({
        where: { id },
        data: { expiresAt: new Date(clock.now().getTime() - 1_000) },
      });

      const restored = (await postAction('listings', id, 'restore').expect(200))
        .body as AdminPost;
      const missing = await http()
        .get(`/v1/admin/feed/listings/${randomUUID()}`)
        .set('Authorization', as(admin));
      const removeMissing = await postAction(
        'listings',
        randomUUID(),
        'remove',
        {
          reasonCode: 'duplicate',
        },
      );

      expect(restored.status).toBe('expired');
      for (const res of [missing, removeMissing]) {
        expect([res.status, errorOf(res).code]).toEqual([404, 'NOT_FOUND']);
      }
    });

    it('refuses a bad listing filter', async () => {
      const res = await http()
        .get('/v1/admin/feed/listings')
        .query({ status: 'deleted', limit: 51 })
        .set('Authorization', as(admin));

      expect(res.status).toBe(400);
      expect(
        (errorOf(res).details as { field: string }[])
          .map((entry) => entry.field)
          .sort(),
      ).toEqual(['limit', 'status']);
    });

    it('lists, counts, shows, removes and restores a buy request', async () => {
      const owner = await customer('mod-desk-request');
      const reporter = await seller('mod-desk-request-reporter');
      const countsBefore = await adminGet<Record<string, number>>(
        '/v1/admin/feed/buy-requests/counts',
      );
      const here = `مدينة ${randomUUID().slice(0, 8)}`;
      const { id } = await buyRequest(owner, here);
      await reported(reporter, 'buy_request', id);

      const page = await adminGet<Page<AdminPost>>(
        '/v1/admin/feed/buy-requests',
        { status: 'open', reported: true, city: here },
      );
      const countsAfter = await adminGet<Record<string, number>>(
        '/v1/admin/feed/buy-requests/counts',
      );
      const shown = await adminGet<AdminPost>(
        `/v1/admin/feed/buy-requests/${id}`,
      );
      const removed = (
        await postAction('buy-requests', id, 'remove', {
          reasonCode: 'prohibited_item',
        }).expect(200)
      ).body as AdminPost;
      const twice = await postAction('buy-requests', id, 'remove', {
        reasonCode: 'duplicate',
      });
      const removedList = await adminGet<Page<AdminPost>>(
        '/v1/admin/feed/buy-requests',
        { status: 'removed', city: here },
      );
      const restored = (
        await postAction('buy-requests', id, 'restore').expect(200)
      ).body as AdminPost;

      expect(page.items.map((item) => item.id)).toEqual([id]);
      expect(page.items[0]).toMatchObject({
        status: 'open',
        openReports: 1,
        owner: { id: owner.userId, phone: owner.phone, feedBanned: false },
      });
      expect(Object.keys(countsAfter).sort()).toEqual([
        'closed',
        'expired',
        'open',
        'removed',
        'reported',
      ]);
      expect(countsAfter).toEqual({
        ...countsBefore,
        open: (countsBefore.open ?? 0) + 1,
        reported: (countsBefore.reported ?? 0) + 1,
      });
      expect(shown).toMatchObject({
        id,
        removedBy: null,
        reports: [{ targetType: 'buy_request', status: 'open' }],
        allowedActions: ['remove'],
      });
      expect(removed).toMatchObject({
        status: 'removed',
        removedReasonCode: 'prohibited_item',
        removedNote: null,
        removedBy: { id: admin.userId },
        allowedActions: ['restore'],
      });
      expect([twice.status, twice.body]).toEqual([
        409,
        expect.objectContaining({
          code: 'LISTING_ACTION_NOT_ALLOWED',
          details: { status: 'removed', action: 'remove' },
        }),
      ]);
      expect(removedList.items.map((item) => item.id)).toEqual([id]);
      expect(restored).toMatchObject({
        status: 'open',
        removedAt: null,
        allowedActions: ['remove'],
      });
      expect(await notices(owner.userId, 'feed_listing_removed')).toBe(1);
      expect(await notices(owner.userId, 'feed_listing_restored')).toBe(1);
    });
  });
});
