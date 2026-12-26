import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { UsersService } from '@modules/users';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type MyRequest = {
  id: string;
  type: { id: string; code: string };
  quantity: number;
  unit: string;
  unitWeightKg: number | null;
  budgetHalalasPerUnit: number | null;
  city: string;
  location: { latitude: number; longitude: number } | null;
  distanceKm: number | null;
  neededBy: string | null;
  notes: string | null;
  status: string;
  expiresAt: string;
  responsesCount: number;
  requester: { firstName: string | null };
  createdAt: string;
  allowedActions: string[];
  removedReasonCode: string | null;
  removedNote: string | null;
};
type Board = {
  items: Omit<
    MyRequest,
    'allowedActions' | 'removedReasonCode' | 'removedNote'
  >[];
  nextCursor: string | null;
  totalCount: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** A city of the suite's own, so the board's filters see only its requests. */
const CITY = `مدينة-${randomUUID().slice(0, 8)}`;

/**
 * Feed buy requests end to end (FED-API-1, contract docs/contracts/v11-part4/feed.md
 * §2.3, §3.5–3.7, §4.1, §4.2, §4.5): the flag, posting with idempotency and the open
 * limit, the owner's list, edit and close (each answer equals the next GET), the public
 * board (filters, `nearest`, the cursor rule, expiry on read, deactivated requesters) and
 * detail, the signed-in detail, and respond through chat's opener (one conversation, one
 * count and one push on a double respond; CONVERSATION_SELF, USER_BLOCKED). Writes the
 * `feed` and `chat` flags (operations settings), restored, so it runs in the serial
 * phase; it deletes its requests, responses, conversations, blocks and notices.
 */
describe('Feed buy requests (e2e)', () => {
  const clock = new TestClock();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let alfalfaId: string;
  let buyer: TestUser;
  let seller: TestUser;
  let other: TestUser;
  const users: TestUser[] = [];
  let savedFlags: { feed: boolean; chat: boolean } = {
    feed: false,
    chat: false,
  };

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const setFlag = (flag: 'feed' | 'chat', on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object(${flag}::text, ${on}::boolean)
    WHERE "singleton"`;
  const codeOf = (res: request.Response) => (res.body as { code: string }).code;
  const today = () => RiyadhCalendar.dateOf(clock.now());

  const customer = async (label: string): Promise<TestUser> => {
    const user = await journey.customer(label);
    users.push(user);
    return user;
  };
  const body = (overrides: Record<string, unknown> = {}) => ({
    typeId: alfalfaId,
    quantity: 5,
    unit: 'ton',
    budgetHalalasPerUnit: 185_000,
    city: CITY,
    location: { latitude: 24.71364, longitude: 46.67535 },
    neededBy: RiyadhCalendar.addDays(today(), 10),
    notes: 'برسيم حجازي نظيف',
    ...overrides,
  });
  const post = (user: TestUser, payload: object = body(), key = randomUUID()) =>
    http()
      .post('/v1/customer/feed/my/buy-requests')
      .set('Authorization', as(user))
      .set('Idempotency-Key', key)
      .send(payload);
  const created = async (user: TestUser, payload: object = body()) =>
    (await post(user, payload).expect(201)).body as MyRequest;
  const mine = async (user: TestUser, id: string) =>
    (
      await http()
        .get(`/v1/customer/feed/my/buy-requests/${id}`)
        .set('Authorization', as(user))
        .expect(200)
    ).body as MyRequest;
  const board = async (query: Record<string, string> = {}) =>
    (
      await http()
        .get('/v1/public/feed/buy-requests')
        .query({ city: CITY, ...query })
        .expect(200)
    ).body as Board;
  const setBanned = (user: TestUser, on: boolean) =>
    prisma.user.update({
      where: { id: user.userId },
      data: on
        ? { feedBanned: true, feedBannedAt: new Date(), feedBanReason: 'e2e' }
        : { feedBanned: false, feedBannedAt: null, feedBanReason: null },
    });
  const respond = (user: TestUser, id: string) =>
    http()
      .post(`/v1/customer/feed/buy-requests/${id}/respond`)
      .set('Authorization', as(user));
  const respondedNotices = (requestId: string) =>
    prisma.outboxEvent.findMany({
      where: {
        topic: 'notifications.transactional',
        AND: [
          { payload: { path: ['feedBuyRequestId'], equals: requestId } },
          { payload: { path: ['kind'], equals: 'feed_buy_request_responded' } },
        ],
      },
    });
  /** Chat rows of this suite's users: conversations restrict deleting a user. */
  const deleteChat = async () => {
    const ids = users.map((user) => user.userId);
    const mine = { OR: [{ buyerId: { in: ids } }, { sellerId: { in: ids } }] };
    await prisma.chatMessage.deleteMany({ where: { conversation: mine } });
    await prisma.conversation.deleteMany({ where: mine });
    await prisma.userBlock.deleteMany({ where: { blockerId: { in: ids } } });
    for (const id of ids) {
      await prisma.outboxEvent.deleteMany({
        where: { payload: { path: ['userId'], equals: id } },
      });
    }
  };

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
    buyer = await customer('feed-br-buyer');
    seller = await customer('feed-br-seller');
    other = await customer('feed-br-other');
    await app.get(UsersService).markFeedSeller(seller.userId);
    await setFlag('feed', true);
    await setFlag('chat', true);
  });

  afterEach(async () => {
    await deleteChat();
    await prisma.feedBuyRequest.deleteMany({
      where: { requesterId: { in: users.map((user) => user.userId) } },
    });
    await setFlag('feed', true);
    await setFlag('chat', true);
  });

  afterAll(async () => {
    if (app === undefined) return;
    try {
      await deleteChat();
      await prisma.feedBuyRequest.deleteMany({
        where: { requesterId: { in: users.map((user) => user.userId) } },
      });
      await setFlag('feed', savedFlags.feed);
      await setFlag('chat', savedFlags.chat);
      await journey.cleanUp();
    } finally {
      await app.close();
    }
  });

  describe('the flags and signing in', () => {
    it('answers FEATURE_DISABLED on every buy-request route while feed is off', async () => {
      const { id } = await created(buyer);
      await setFlag('feed', false);
      for (const res of [
        await post(buyer, {}),
        await http()
          .get('/v1/customer/feed/my/buy-requests')
          .set('Authorization', as(buyer)),
        await http()
          .get(`/v1/customer/feed/my/buy-requests/${id}`)
          .set('Authorization', as(buyer)),
        await http()
          .patch(`/v1/customer/feed/my/buy-requests/${id}`)
          .set('Authorization', as(buyer))
          .send({}),
        await http()
          .post(`/v1/customer/feed/my/buy-requests/${id}/close`)
          .set('Authorization', as(buyer)),
        await http()
          .get(`/v1/customer/feed/buy-requests/${id}`)
          .set('Authorization', as(seller)),
        await respond(seller, id),
        await http().get('/v1/public/feed/buy-requests'),
        await http().get(`/v1/public/feed/buy-requests/${id}`),
      ]) {
        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({
          code: 'FEATURE_DISABLED',
          details: { feature: 'feed' },
        });
      }
    });

    it('answers respond with FEATURE_DISABLED for chat while chat is off', async () => {
      const { id } = await created(buyer);
      await setFlag('chat', false);
      const res = await respond(seller, id).expect(404);
      expect(res.body).toMatchObject({
        code: 'FEATURE_DISABLED',
        details: { feature: 'chat' },
      });
    });

    it('answers 401 to a guest on the customer routes', async () => {
      const id = randomUUID();
      for (const res of [
        await http().post('/v1/customer/feed/my/buy-requests').send({}),
        await http().get('/v1/customer/feed/my/buy-requests'),
        await http().get(`/v1/customer/feed/buy-requests/${id}`),
        await http().post(`/v1/customer/feed/buy-requests/${id}/respond`),
      ]) {
        expect(res.status).toBe(401);
        expect(codeOf(res)).toBe('UNAUTHORIZED');
      }
    });
  });

  describe('my buy requests', () => {
    it('posts an open request ending with neededBy; the answer equals the next GET', async () => {
      const neededBy = RiyadhCalendar.addDays(today(), 3);
      const request = await created(buyer, body({ neededBy }));

      expect(request).toMatchObject({
        type: { id: alfalfaId, code: 'alfalfa' },
        quantity: 5,
        unit: 'ton',
        unitWeightKg: null,
        status: 'open',
        location: { latitude: 24.71364, longitude: 46.67535 },
        distanceKm: null,
        neededBy,
        responsesCount: 0,
        allowedActions: ['edit', 'close'],
        removedReasonCode: null,
        removedNote: null,
        expiresAt: new Date(
          RiyadhCalendar.startOf(
            RiyadhCalendar.addDays(neededBy, 1),
          ).getTime() - 1000,
        ).toISOString(),
      });
      expect(await mine(buyer, request.id)).toEqual(request);
    });

    it('answers a repeat of the key with the first request (200); another body is IDEMPOTENCY_KEY_REUSED', async () => {
      const key = randomUUID();
      const first = (await post(buyer, body(), key).expect(201))
        .body as MyRequest;
      const again = (await post(buyer, body(), key).expect(200))
        .body as MyRequest;
      expect(again).toEqual(first);
      expect(
        codeOf(await post(buyer, body({ quantity: 6 }), key).expect(422)),
      ).toBe('IDEMPOTENCY_KEY_REUSED');
      expect(
        await prisma.feedBuyRequest.count({
          where: { requesterId: buyer.userId },
        }),
      ).toBe(1);
    });

    it('refuses a missing Idempotency-Key', async () => {
      const res = await http()
        .post('/v1/customer/feed/my/buy-requests')
        .set('Authorization', as(buyer))
        .send(body())
        .expect(400);
      expect(res.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'Idempotency-Key' }],
      });
    });

    it.each([
      ['a weight on tons', { unitWeightKg: 20 }, 'unitWeightKg'],
      ['a past neededBy', { neededBy: '2020-01-01' }, 'neededBy'],
      [
        'an unknown type',
        { typeId: '00000000-0000-4000-8000-000000000000' },
        'typeId',
      ],
      [
        'a point outside Saudi Arabia',
        { location: { latitude: 40, longitude: 46 } },
        'location',
      ],
      ['a zero quantity', { quantity: 0 }, 'quantity'],
    ])('refuses %s', async (_label, overrides, field) => {
      const res = await post(buyer, body(overrides)).expect(400);
      expect(codeOf(res)).toBe('VALIDATION_FAILED');
      expect(JSON.stringify(res.body)).toContain(field);
    });

    it('refuses a hidden type with FEED_TYPE_HIDDEN', async () => {
      const hidden = await prisma.feedType.create({
        data: {
          code: `e2e-${randomUUID().slice(0, 8)}`,
          nameAr: 'مخفي',
          nameEn: 'Hidden',
          sortOrder: 900,
          isHidden: true,
        },
      });
      try {
        const res = await post(buyer, body({ typeId: hidden.id })).expect(422);
        expect(res.body).toMatchObject({
          code: 'FEED_TYPE_HIDDEN',
          details: { typeId: hidden.id },
        });
      } finally {
        await prisma.feedType.delete({ where: { id: hidden.id } });
      }
    });

    it('refuses an 11th open request with FEED_BUY_REQUEST_LIMIT', async () => {
      for (let n = 0; n < 10; n += 1) await created(other);
      const res = await post(other).expect(409);
      expect(res.body).toMatchObject({
        code: 'FEED_BUY_REQUEST_LIMIT',
        details: { max: 10 },
      });
    });

    it('edits, recomputing expiresAt from the original createdAt; the answer equals the next GET', async () => {
      const request = await created(buyer, body({ neededBy: null }));
      const res = await http()
        .patch(`/v1/customer/feed/my/buy-requests/${request.id}`)
        .set('Authorization', as(buyer))
        .send({
          quantity: 8,
          notes: null,
          neededBy: RiyadhCalendar.addDays(today(), 60),
        })
        .expect(200);
      const edited = res.body as MyRequest;
      expect(edited).toMatchObject({
        quantity: 8,
        notes: null,
        status: 'open',
      });
      expect(edited.expiresAt).toBe(
        new Date(
          new Date(request.createdAt).getTime() + 14 * DAY_MS,
        ).toISOString(),
      );
      expect(await mine(buyer, request.id)).toEqual(edited);
    });

    it('closes once; a second close is the same answer; then edit and close are refused', async () => {
      const request = await created(buyer);
      const close = () =>
        http()
          .post(`/v1/customer/feed/my/buy-requests/${request.id}/close`)
          .set('Authorization', as(buyer));
      const closed = (await close().expect(200)).body as MyRequest;
      expect(closed).toMatchObject({ status: 'closed', allowedActions: [] });
      expect((await close().expect(200)).body).toEqual(closed);
      expect(await mine(buyer, request.id)).toEqual(closed);
      const edit = await http()
        .patch(`/v1/customer/feed/my/buy-requests/${request.id}`)
        .set('Authorization', as(buyer))
        .send({ quantity: 2 })
        .expect(409);
      expect(edit.body).toMatchObject({
        code: 'FEED_BUY_REQUEST_ACTION_NOT_ALLOWED',
        details: { status: 'closed', action: 'edit' },
      });
    });

    it('answers NOT_FOUND on another customer’s request, on every my route', async () => {
      const { id } = await created(buyer);
      for (const res of [
        await http()
          .get(`/v1/customer/feed/my/buy-requests/${id}`)
          .set('Authorization', as(other)),
        await http()
          .patch(`/v1/customer/feed/my/buy-requests/${id}`)
          .set('Authorization', as(other))
          .send({ quantity: 2 }),
        await http()
          .post(`/v1/customer/feed/my/buy-requests/${id}/close`)
          .set('Authorization', as(other)),
      ]) {
        expect(res.status).toBe(404);
        expect(codeOf(res)).toBe('NOT_FOUND');
      }
    });

    it('lists mine by status as of now (an open request past expiresAt is expired)', async () => {
      const live = await created(buyer);
      const late = await created(buyer);
      await prisma.feedBuyRequest.update({
        where: { id: late.id },
        data: { expiresAt: new Date(clock.now().getTime() - 1000) },
      });
      const list = async (status?: string) =>
        (
          (
            await http()
              .get('/v1/customer/feed/my/buy-requests')
              .query(status === undefined ? {} : { status })
              .set('Authorization', as(buyer))
              .expect(200)
          ).body as { items: MyRequest[] }
        ).items.map((item) => [item.id, item.status]);
      expect(await list()).toEqual([
        [late.id, 'expired'],
        [live.id, 'open'],
      ]);
      expect(await list('open')).toEqual([[live.id, 'open']]);
      expect(await list('expired')).toEqual([[late.id, 'expired']]);
    });
  });

  describe('the public board and details', () => {
    it('shows open requests, rounded, first name only, and drops expired and closed ones at once', async () => {
      const shown = await created(buyer);
      const late = await created(buyer);
      const closed = await created(buyer);
      await prisma.feedBuyRequest.update({
        where: { id: late.id },
        data: { expiresAt: new Date(clock.now().getTime() - 1000) },
      });
      await prisma.feedBuyRequest.update({
        where: { id: closed.id },
        data: { status: 'closed' },
      });

      const page = await board();
      expect(page.items.map((item) => item.id)).toEqual([shown.id]);
      expect(page.totalCount).toBe(1);
      expect(page.items[0]).toMatchObject({
        location: { latitude: 24.71, longitude: 46.68 },
        status: 'open',
      });
      expect(page.items[0]).not.toHaveProperty('allowedActions');

      const detail = async (id: string) =>
        http().get(`/v1/public/feed/buy-requests/${id}`);
      expect((await detail(shown.id)).status).toBe(200);
      for (const [id, reason] of [
        [late.id, 'expired'],
        [closed.id, 'closed'],
        [randomUUID(), null],
      ] as const) {
        const res = await detail(id);
        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({
          code: 'FEED_BUY_REQUEST_NOT_FOUND',
          details: { reason },
        });
      }
    });

    it('sorts nearest with distanceKm ascending, requests without a location last', async () => {
      const far = await created(
        buyer,
        body({ location: { latitude: 21.5, longitude: 39.2 } }),
      );
      const none = await created(buyer, body({ location: null }));
      const near = await created(
        buyer,
        body({ location: { latitude: 24.72, longitude: 46.68 } }),
      );
      const query = { sort: 'nearest', near: '24.7136,46.6753', limit: '2' };

      const first = await board(query);
      expect(first.items.map((item) => item.id)).toEqual([near.id, far.id]);
      expect(first.items[0]?.distanceKm).toBeLessThan(
        first.items[1]?.distanceKm ?? 0,
      );
      expect(first.totalCount).toBe(3);
      const second = await board({ ...query, cursor: first.nextCursor ?? '' });
      expect(second.items.map((item) => [item.id, item.distanceKm])).toEqual([
        [none.id, null],
      ]);
      expect(second.nextCursor).toBeNull();

      const foreign = await http()
        .get('/v1/public/feed/buy-requests')
        .query({ city: CITY, cursor: first.nextCursor ?? '' })
        .expect(400);
      expect(foreign.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'cursor' }],
      });
      const noNear = await http()
        .get('/v1/public/feed/buy-requests')
        .query({ sort: 'nearest' })
        .expect(400);
      expect(noNear.body).toMatchObject({ details: [{ field: 'near' }] });
    });

    it('drops a deactivated requester’s requests from the board and details', async () => {
      const gone = await customer('feed-br-gone');
      const request = await created(gone);
      await prisma.user.update({
        where: { id: gone.userId },
        data: { disabledAt: clock.now(), disabledReason: 'e2e' },
      });
      expect((await board()).items.map((item) => item.id)).not.toContain(
        request.id,
      );
      for (const res of [
        await http().get(`/v1/public/feed/buy-requests/${request.id}`),
        await http()
          .get(`/v1/customer/feed/buy-requests/${request.id}`)
          .set('Authorization', as(seller)),
        await respond(seller, request.id),
      ]) {
        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({
          code: 'FEED_BUY_REQUEST_NOT_FOUND',
          details: { reason: null },
        });
      }
    });

    it('lets a banned requester read and close their own requests (#998)', async () => {
      const request = await created(buyer);
      await setBanned(buyer, true);
      try {
        // Only close while banned (#1006).
        expect(await mine(buyer, request.id)).toMatchObject({
          id: request.id,
          status: 'open',
          allowedActions: ['close'],
        });
        const list = (
          await http()
            .get('/v1/customer/feed/my/buy-requests')
            .set('Authorization', as(buyer))
            .expect(200)
        ).body as { items: { id: string; allowedActions: string[] }[] };
        expect(
          list.items.find((item) => item.id === request.id)?.allowedActions,
        ).toEqual(['close']);
        await http()
          .post(`/v1/customer/feed/my/buy-requests/${request.id}/close`)
          .set('Authorization', as(buyer))
          .expect(200);
      } finally {
        await setBanned(buyer, false);
      }
    });

    it('signed in, leaves out the requests of a user the caller blocked; the public board keeps them (#998)', async () => {
      const blocked = await customer('feed-br-blocked');
      const request = await created(blocked);
      const viewer = await customer('feed-br-blocker');
      await prisma.userBlock.create({
        data: { blockerId: viewer.userId, blockedId: blocked.userId },
      });
      const signedIn = async (who: TestUser) =>
        (
          await http()
            .get('/v1/customer/feed/buy-requests')
            .set('Authorization', as(who))
            .query({ city: CITY, limit: '50' })
            .expect(200)
        ).body as Board;

      const hidden = await signedIn(viewer);
      expect(hidden.items.map((item) => item.id)).not.toContain(request.id);
      const shown = await board({ limit: '50' });
      expect(shown.items.map((item) => item.id)).toContain(request.id);
      expect(hidden.totalCount).toBe(shown.totalCount - 1);
      expect((await signedIn(blocked)).totalCount).toBe(shown.totalCount);
      await http().get('/v1/customer/feed/buy-requests').expect(401);
    });

    it('gives the signed-in detail isMine and canRespond', async () => {
      const request = await created(buyer);
      const detail = async (user: TestUser) =>
        (
          await http()
            .get(`/v1/customer/feed/buy-requests/${request.id}`)
            .set('Authorization', as(user))
            .expect(200)
        ).body as Record<string, unknown>;
      expect(await detail(seller)).toMatchObject({
        isMine: false,
        canRespond: true,
        blockedByMe: false,
        blockedMe: false,
      });
      expect(await detail(other)).toMatchObject({
        isMine: false,
        canRespond: false,
      });
      expect(await detail(buyer)).toMatchObject({
        isMine: true,
        canRespond: false,
      });

      // A seller banned from the feed reads it but cannot respond (#993).
      await setBanned(seller, true);
      try {
        expect(await detail(seller)).toMatchObject({
          status: 'open',
          canRespond: false,
        });
      } finally {
        await setBanned(seller, false);
      }
      expect((await detail(seller)).canRespond).toBe(true);
    });
  });

  describe('respond', () => {
    it('refuses a customer who is not a seller', async () => {
      const { id } = await created(buyer);
      expect(codeOf(await respond(other, id).expect(403))).toBe(
        'FEED_SELLER_REQUIRED',
      );
    });

    it('refuses a closed or expired request with FEED_BUY_REQUEST_CLOSED', async () => {
      const closed = await created(buyer);
      const late = await created(buyer);
      await prisma.feedBuyRequest.update({
        where: { id: closed.id },
        data: { status: 'closed' },
      });
      await prisma.feedBuyRequest.update({
        where: { id: late.id },
        data: { expiresAt: new Date(clock.now().getTime() - 1000) },
      });
      for (const [id, status] of [
        [closed.id, 'closed'],
        [late.id, 'expired'],
      ] as const) {
        const res = await respond(seller, id).expect(409);
        expect(res.body).toMatchObject({
          code: 'FEED_BUY_REQUEST_CLOSED',
          details: { status },
        });
      }
    });

    it('answers FEED_BUY_REQUEST_NOT_FOUND for an unknown request', async () => {
      const res = await respond(seller, randomUUID()).expect(404);
      expect(res.body).toMatchObject({
        code: 'FEED_BUY_REQUEST_NOT_FOUND',
        details: { reason: null },
      });
    });

    it('refuses the seller’s own request', async () => {
      const own = await created(seller);
      expect(codeOf(await respond(seller, own.id).expect(409))).toBe(
        'CONVERSATION_SELF',
      );
    });

    it('opens one conversation on a double respond, counts the seller once and writes one push', async () => {
      const { id } = await created(buyer);

      const first = (await respond(seller, id).expect(200)).body as {
        id: string;
        myRole: string;
        counterpart: { userId: string };
      };
      const again = (await respond(seller, id).expect(200)).body as {
        id: string;
      };

      expect(again.id).toBe(first.id);
      expect(first).toMatchObject({
        myRole: 'seller',
        counterpart: { userId: buyer.userId },
      });
      expect((await mine(buyer, id)).responsesCount).toBe(1);
      expect(await respondedNotices(id)).toHaveLength(1);
    });

    it('records a conversation opened through chat as a response: counted once, one push, then respond answers it', async () => {
      const { id } = await created(buyer);

      const opened = (
        await http()
          .post('/v1/customer/conversations')
          .set('Authorization', as(seller))
          .send({ contextType: 'feed_buy_request', contextId: id })
          .expect(200)
      ).body as { id: string };

      expect((await mine(buyer, id)).responsesCount).toBe(1);
      expect(await respondedNotices(id)).toHaveLength(1);
      const answered = (await respond(seller, id).expect(200)).body as {
        id: string;
      };
      expect(answered.id).toBe(opened.id);
      expect((await mine(buyer, id)).responsesCount).toBe(1);
      expect(await respondedNotices(id)).toHaveLength(1);
    });

    it('answers USER_BLOCKED once the requester blocked the seller, recording nothing', async () => {
      const { id } = await created(buyer);
      await http()
        .post(`/v1/customer/users/${seller.userId}/block`)
        .set('Authorization', as(buyer))
        .expect(200);

      expect(codeOf(await respond(seller, id).expect(403))).toBe(
        'USER_BLOCKED',
      );
      expect(
        await prisma.feedBuyRequestResponse.count({ where: { requestId: id } }),
      ).toBe(0);
    });
  });
});
