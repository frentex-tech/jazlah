import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { getQueueToken } from '@nestjs/bullmq';
import type { INestApplication } from '@nestjs/common';
import type { Job, Queue } from 'bullmq';
import type { Redis } from 'ioredis';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { CLOCK } from '@common/time/clock.port';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { redisConfig } from '@config/redis.config';
import { PrismaService } from '@infra/database/prisma.service';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { keyedRateLimitKey } from '@infra/rate-limit/keyed-rate-limit-key';
import { RATE_LIMIT_REDIS } from '@infra/rate-limit/rate-limit.constants';
import { rateLimitKeys } from '@infra/rate-limit/rate-limit-keys';
import type { RealtimePresence } from '@infra/realtime/realtime-presence.port';
import { REALTIME_PRESENCE } from '@infra/realtime/realtime-presence.token';
import {
  FakePushProvider,
  NOTIFICATION_PROVIDER,
} from '@integrations/push/testing';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import {
  ACCESS_TOKENS,
  type AccessTokens,
} from '@modules/auth/domain/ports/access-tokens.port';
import { ChatPushProcessor } from '@modules/chat/chat-push.processor';
import { ExpireFeedBuyRequestsUseCase } from '@modules/feed/application/expire-feed-buy-requests.use-case';
import { ExpireFeedListingsUseCase } from '@modules/feed/application/expire-feed-listings.use-case';
import { NotifyExpiringFeedListingsUseCase } from '@modules/feed/application/notify-expiring-feed-listings.use-case';
import { MaterializeNotificationUseCase } from '@modules/notifications/application/materialize-notification.use-case';
import { UsersService } from '@modules/users';
import { createHttpApp } from '../support/create-http-app';
import {
  FILE_STARTS,
  VendorJourney,
  type TestUser,
} from '../support/vendor-journey';

type Name = { ar: string; en: string };
type FeedTypeBody = { id: string; code: string; name: Name; sortOrder: number };
type AdminFeedType = FeedTypeBody & {
  isHidden: boolean;
  activeListingsCount: number;
};
type Listing = {
  id: string;
  type: { id: string; code: string; name: Name };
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
  deliveryAvailable: boolean;
  deliveryNotes: string | null;
  status: string;
  expiresAt: string;
  seller: {
    id: string;
    name: string | null;
    city: string | null;
    sellerSince: string | null;
    phone?: string;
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
type ListingDetail = Listing & {
  isMine: boolean;
  canChat: boolean;
  blockedByMe: boolean;
  blockedMe: boolean;
};
type BuyRequest = {
  id: string;
  quantity: number;
  unit: string;
  budgetHalalasPerUnit: number | null;
  city: string;
  location: { latitude: number; longitude: number } | null;
  distanceKm: number | null;
  neededBy: string | null;
  notes: string | null;
  status: string;
  expiresAt: string;
  responsesCount: number;
  requester?: { firstName: string | null };
  allowedActions?: string[];
  createdAt: string;
};
type BuyRequestDetail = BuyRequest & {
  isMine: boolean;
  canRespond: boolean;
  blockedByMe: boolean;
  blockedMe: boolean;
};
type Application = {
  id: string;
  businessName: string;
  crNumber: string | null;
  city: string;
  types: FeedTypeBody[];
  documentMediaId: string | null;
  notes: string | null;
  status: string;
  rejectionReasonCode: string | null;
  rejectionNote: string | null;
  createdAt: string;
  decidedAt: string | null;
};
type AdminApplication = Omit<Application, 'documentMediaId'> & {
  applicant: { id: string; isFeedSeller: boolean; feedBanned: boolean };
  decidedBy: { id: string; name: string | null } | null;
  allowedActions: string[];
};
type FeedMe = {
  sellerStatus: string;
  application: Application | null;
  listingCounts: Record<'active' | 'paused' | 'expired' | 'removed', number>;
  maxActiveListings: number;
  feedBanned: boolean;
};
type Message = {
  id: string;
  conversationId: string;
  clientMessageId: string;
  senderId: string;
  sentByMe: boolean;
  type: 'text' | 'image';
  body: string | null;
  image: { url: string; expiresAt: string; contentType: string } | null;
  readAt: string | null;
  createdAt: string;
};
type Conversation = {
  id: string;
  context: {
    type: string;
    id: string;
    title: string | null;
    typeName: Name | null;
    quantity: number | null;
    imageUrl: string | null;
    status: string;
    available: boolean;
    priceHalalasPerUnit: number | null;
    unit: string | null;
    unitWeightKg: number | null;
  };
  myRole: 'buyer' | 'seller';
  counterpart: { userId: string; name: string | null };
  lastMessage: {
    id: string;
    type: string;
    body: string | null;
    sentByMe: boolean;
  } | null;
  unreadCount: number;
  counterpartReadUpToMessageId: string | null;
  blockedByMe: boolean;
  blockedMe: boolean;
  canSend: boolean;
  readOnlyReason: string | null;
  lastMessageAt: string;
  createdAt: string;
};
type Report = {
  id: string;
  number: number;
  targetType: string;
  targetId: string;
  reason: string;
  status: string;
  createdAt: string;
};
type ReportDetail = Report & {
  note: string | null;
  reporter: { id: string; name: string | null };
  reportedUser: { id: string; name: string | null; feedBanned: boolean };
  context: { type: string; id: string; title: string; status: string };
  previousReports: number;
  actions: { action: string; note: string | null; by: { id: string } | null }[];
  allowedActions: string[];
  closedAt: string | null;
};
type BanState = {
  id: string;
  name: string | null;
  phone: string;
  isFeedSeller: boolean;
  feedBanned: boolean;
  feedBannedAt: string | null;
  feedBanReason: string | null;
  bannedBy: { id: string; name: string | null } | null;
  reportId: string | null;
};
type Notice = {
  id: string;
  type: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  data: { route: string; id: string };
};
type Page<T> = { items: T[]; nextCursor: string | null; totalCount?: number };
type ErrorBody = { code: string; details?: unknown };
type SocketEvent = { name: string; payload: Record<string, unknown> };
type Listener = { socket: Socket; events: SocketEvent[] };
type Method = 'get' | 'post' | 'patch' | 'put' | 'delete';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** D0 = 2027-03-10 09:00 Riyadh (the plan's frozen time). */
const D0 = new Date('2027-03-10T06:00:00.000Z');
const plus = (ms: number, from: Date = D0) => new Date(from.getTime() + ms);
const iso = (date: Date) => date.toISOString();
/** P0, the buyer's point in Riyadh. */
const P0 = { latitude: 24.7136, longitude: 46.6753 };
const NEAR = `${P0.latitude},${P0.longitude}`;
/** A point `km` north of P0. */
const north = (km: number) => ({
  latitude: Number((P0.latitude + km / 110.77).toFixed(5)),
  longitude: P0.longitude,
});
const RIYADH = 'الرياض';
const KHARJ = 'الخرج';
const WITHIN_MS = 1_000;
const anyString: unknown = expect.any(String);

type ActorKey = 'B1' | 'B2' | 'B4' | 'S1' | 'S2' | 'S3' | 'X' | 'D';
const NAMES: Record<ActorKey, string> = {
  B1: 'سلطان القحطاني',
  B2: 'فهد العتيبي',
  B4: 'علي الزهراني',
  S1: 'محمد الدوسري',
  S2: 'ناصر المطيري',
  S3: 'ماجد الغامدي',
  X: 'خالد الشمري',
  D: 'سعد الحربي',
};
const BUSINESS: Partial<Record<ActorKey, string>> = {
  S1: 'مؤسسة الواحة للأعلاف',
  X: 'مؤسسة السهل للأعلاف',
  D: 'مؤسسة النخيل للأعلاف',
  S3: 'مؤسسة الريان للأعلاف',
};

type ListingKey = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6';
/** The plan's listings L1–L6. */
const SPEC: Record<
  ListingKey,
  {
    seller: ActorKey;
    type: string;
    title: string;
    unit: string;
    unitWeightKg: number | null;
    price: number;
    city: string;
    delivery: boolean;
    km: number;
  }
> = {
  L1: {
    seller: 'S1',
    type: 'alfalfa',
    title: 'برسيم حجازي درجة أولى',
    unit: 'bale',
    unitWeightKg: 20,
    price: 2_500,
    city: RIYADH,
    delivery: true,
    km: 2,
  },
  L2: {
    seller: 'S1',
    type: 'barley',
    title: 'شعير بلدي نظيف',
    unit: 'bag',
    unitWeightKg: null,
    price: 6_000,
    city: RIYADH,
    delivery: false,
    km: 15,
  },
  L3: {
    seller: 'S1',
    type: 'corn',
    title: 'ذرة صفراء مجروشة',
    unit: 'ton',
    unitWeightKg: null,
    price: 120_000,
    city: KHARJ,
    delivery: false,
    km: 40,
  },
  L4: {
    seller: 'X',
    type: 'alfalfa',
    title: 'برسيم بلدي',
    unit: 'bale',
    unitWeightKg: null,
    price: 2_200,
    city: RIYADH,
    delivery: false,
    km: 5,
  },
  L5: {
    seller: 'S1',
    type: 'straw',
    title: 'تبن ناعم',
    unit: 'kg',
    unitWeightKg: null,
    price: 150,
    city: RIYADH,
    delivery: false,
    km: 8,
  },
  L6: {
    seller: 'D',
    type: 'barley',
    title: 'شعير مستورد',
    unit: 'bag',
    unitWeightKg: null,
    price: 6_000,
    city: RIYADH,
    delivery: false,
    km: 12,
  },
};
type World = Record<ListingKey, MyListing>;

/** Every key (deep) of a response body, to prove a field is absent anywhere in it. */
function keysOf(value: unknown, into = new Set<string>()): Set<string> {
  if (Array.isArray(value)) for (const item of value) keysOf(item, into);
  else if (typeof value === 'object' && value !== null)
    for (const [key, inner] of Object.entries(value)) {
      into.add(key);
      keysOf(inner, into);
    }
  return into;
}

/** Whether a camelCase key names a VAT, fee, total, commission or tax amount (NOP-02). */
const money = (key: string) =>
  key
    .split(/(?=[A-Z])|_/)
    .some((word) =>
      ['vat', 'fee', 'fees', 'total', 'commission', 'tax'].includes(
        word.toLowerCase(),
      ),
    );

/**
 * Part 4 feed marketplace + chat journeys (#150 FED-API-2, plan
 * docs/qa/feed-chat-test-plan.md; contracts docs/contracts/v11-part4/feed.md, chat.md,
 * moderation.md). Each row of the plan is one test named by its id. The actors are made
 * once; every row builds the listings, requests and chats it needs at the plan's frozen D0
 * (2027-03-10 09:00 Riyadh) and afterEach deletes them, so each row starts from the
 * baseline (flags `feed` and `chat` on, the seeded feed types, the default feed
 * settings). Two API instances share the database and Redis for the realtime rows; the
 * chat push worker runs on the first with the fake push provider; the feed jobs are their
 * use cases called at the frozen time. Writes the flags (operations settings), the feed
 * settings and the feed types, restored, so it runs in the serial phase.
 */
describe('Feed and chat journeys (e2e)', () => {
  const clock = new FixedClock(D0);
  const push = new FakePushProvider();
  const storage = new FakeStorageProvider();
  let app: INestApplication<App>;
  let replica: INestApplication<App>;
  let url: string;
  let replicaUrl: string;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let presence: RealtimePresence;
  let worker: ChatPushProcessor['worker'];
  const A = {} as Record<ActorKey, TestUser>;
  let M: TestUser;
  let N: TestUser;
  let V: TestUser;
  let staffRoleId: string | undefined;
  const types: Record<string, string> = {};
  let savedTypes: {
    id: string;
    nameAr: string;
    nameEn: string;
    sortOrder: number;
    isHidden: boolean;
  }[] = [];
  let savedSettings: {
    listingDays: number;
    expiringSoonHours: number;
    buyRequestDays: number;
    maxActiveListings: number;
  } | null = null;
  let savedFeatures: unknown = {};
  let moneyBefore: Record<string, number> = {};
  const idempotencyKeys: string[] = [];
  const mediaIds: string[] = [];
  const sockets: Socket[] = [];
  const pushJobsDone = new Set<string>();

  const actorIds = () => Object.values(A).map((user) => user.userId);
  const http = () => request(app.getHttpServer());
  const api = (
    method: Method,
    path: string,
    user?: TestUser | null,
    body?: object,
    query?: Record<string, unknown>,
  ): request.Test => {
    let req = http()[method](path);
    if (user) req = req.set('Authorization', `Bearer ${user.accessToken}`);
    if (query !== undefined) req = req.query(query);
    if (body !== undefined) return req.send(body);
    return method === 'get' || method === 'delete' ? req : req.send({});
  };
  async function ok<T>(
    test: PromiseLike<request.Response>,
    status = 200,
  ): Promise<T> {
    const res = await test;
    expect({ status: res.status, body: res.body as unknown }).toEqual({
      status,
      body: expect.anything() as unknown,
    });
    return res.body as T;
  }
  async function fails(
    test: PromiseLike<request.Response>,
    status: number,
    code: string,
    details?: unknown,
  ): Promise<ErrorBody> {
    const res = await test;
    const body = res.body as ErrorBody;
    expect({ status: res.status, code: body.code }).toEqual({ status, code });
    if (details !== undefined) expect(body.details).toEqual(details);
    return body;
  }
  const onField = (field: string): unknown =>
    expect.arrayContaining([expect.objectContaining({ field })]);
  const invalid = (test: PromiseLike<request.Response>, field?: string) =>
    fails(
      test,
      400,
      'VALIDATION_FAILED',
      field === undefined ? undefined : onField(field),
    );
  const disabled = (test: PromiseLike<request.Response>, feature: string) =>
    fails(test, 404, 'FEATURE_DISABLED', { feature });

  const setFlags = (flags: { feed?: boolean; chat?: boolean }) =>
    prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = "features" || ${JSON.stringify(flags)}::jsonb
      WHERE "singleton"`;

  // Sellers, media, listings.
  async function approve(user: TestUser, key: ActorKey): Promise<void> {
    await prisma.feedSellerApplication.create({
      data: {
        userId: user.userId,
        businessName: BUSINESS[key] ?? `مؤسسة ${NAMES[key]}`,
        city: RIYADH,
        status: 'approved',
        decidedAt: D0,
      },
    });
    await app.get(UsersService).markFeedSeller(user.userId);
  }
  const image = (user: TestUser, purpose = 'feed.listing-image') =>
    journey.uploadedFile(user, 'customer', purpose, 'png');
  async function ticket(
    user: TestUser,
    purpose: string,
    contentType = 'image/png',
  ) {
    const body = await ok<{
      mediaId: string;
      url: string;
      fields: Record<string, string>;
      expiresAt: string;
    }>(
      api('post', '/v1/customer/media/uploads', user, { purpose, contentType }),
      201,
    );
    mediaIds.push(body.mediaId);
    return body;
  }
  async function listingBody(
    key: ListingKey,
    overrides: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>> {
    const spec = SPEC[key];
    return {
      typeId: types[spec.type],
      title: spec.title,
      description: 'علف نظيف محفوظ في مستودع مظلل',
      quantity: 100,
      minOrderQuantity: 5,
      unit: spec.unit,
      ...(spec.unitWeightKg === null
        ? {}
        : { unitWeightKg: spec.unitWeightKg }),
      priceHalalasPerUnit: spec.price,
      city: spec.city,
      location: north(spec.km),
      imageMediaIds: [await image(A[spec.seller])],
      deliveryAvailable: spec.delivery,
      ...(spec.delivery ? { deliveryNotes: 'داخل الرياض والخرج' } : {}),
      ...overrides,
    };
  }
  function postListing(
    user: TestUser,
    body: object,
    key: string | null = randomUUID(),
  ): request.Test {
    const req = api('post', '/v1/customer/feed/my/listings', user, body);
    if (key === null) return req;
    idempotencyKeys.push(key);
    return req.set('Idempotency-Key', key);
  }
  const postedAs = async (
    user: TestUser,
    key: ListingKey,
    overrides: Record<string, unknown> = {},
  ) => ok<MyListing>(postListing(user, await listingBody(key, overrides)), 201);
  const myListing = (user: TestUser, id: string) =>
    ok<MyListing>(api('get', `/v1/customer/feed/my/listings/${id}`, user));
  const listingAction = (user: TestUser, id: string, action: string) =>
    action === 'delete'
      ? api('delete', `/v1/customer/feed/my/listings/${id}`, user)
      : action === 'edit'
        ? api('patch', `/v1/customer/feed/my/listings/${id}`, user, {
            quantity: 77,
          })
        : action === 'get'
          ? api('get', `/v1/customer/feed/my/listings/${id}`, user)
          : api('post', `/v1/customer/feed/my/listings/${id}/${action}`, user);
  /** Posts the plan's listings in key order, one minute apart from D0 (L5 then paused). */
  async function world(
    keys: ListingKey[] = ['L1', 'L2', 'L3', 'L4', 'L5'],
  ): Promise<World> {
    const out = {} as World;
    for (const seller of new Set(keys.map((key) => SPEC[key].seller)))
      await approve(A[seller], seller);
    for (const [index, key] of keys.entries()) {
      clock.set(plus(index * MIN));
      out[key] = await postedAs(A[SPEC[key].seller], key);
    }
    if (out.L5 !== undefined)
      out.L5 = await ok<MyListing>(listingAction(A.S1, out.L5.id, 'pause'));
    clock.set(D0);
    return out;
  }
  const browse = async (query: Record<string, unknown> = {}) =>
    ok<Page<Listing>>(
      api('get', '/v1/public/feed/listings', null, undefined, {
        limit: 50,
        ...query,
      }),
    );
  const browseIds = async (query: Record<string, unknown> = {}) =>
    (await browse(query)).items.map((item) => item.id);
  const ids = (...listings: { id: string }[]) => listings.map((l) => l.id);
  const publicListing = (id: string) =>
    api('get', `/v1/public/feed/listings/${id}`);
  const viewerListing = (user: TestUser, id: string) =>
    api('get', `/v1/customer/feed/listings/${id}`, user);
  const listingGone = (id: string, reason: string | null) =>
    fails(publicListing(id), 404, 'FEED_LISTING_NOT_FOUND', { reason });

  // Buy requests.
  const requestBody = (overrides: Record<string, unknown> = {}) => ({
    typeId: types.alfalfa,
    quantity: 5,
    unit: 'ton',
    city: RIYADH,
    notes: 'أحتاج برسيم',
    ...overrides,
  });
  function postRequest(
    user: TestUser,
    body: object,
    key: string = randomUUID(),
  ): request.Test {
    idempotencyKeys.push(key);
    return api('post', '/v1/customer/feed/my/buy-requests', user, body).set(
      'Idempotency-Key',
      key,
    );
  }
  const posted = (user: TestUser, overrides: Record<string, unknown> = {}) =>
    ok<BuyRequest>(postRequest(user, requestBody(overrides)), 201);
  const respond = (user: TestUser, requestId: string) =>
    api('post', `/v1/customer/feed/buy-requests/${requestId}/respond`, user);
  const publicRequest = (id: string) =>
    api('get', `/v1/public/feed/buy-requests/${id}`);
  const board = async (query: Record<string, unknown> = {}) =>
    ok<Page<BuyRequest>>(
      api('get', '/v1/public/feed/buy-requests', null, undefined, {
        limit: 50,
        ...query,
      }),
    );

  // Chat.
  const open = (
    user: TestUser,
    contextId: string,
    contextType = 'feed_listing',
  ) =>
    api('post', '/v1/customer/conversations', user, {
      contextType,
      contextId,
    });
  const opened = async (user: TestUser, contextId: string) =>
    ok<Conversation>(open(user, contextId));
  const send = (
    user: TestUser,
    id: string,
    body: Record<string, unknown> = {},
  ) =>
    api('post', `/v1/customer/conversations/${id}/messages`, user, {
      clientMessageId: randomUUID(),
      type: 'text',
      body: 'السلام عليكم، هل البرسيم متوفر؟',
      ...body,
    });
  const sent = (
    user: TestUser,
    id: string,
    body: Record<string, unknown> = {},
  ) => ok<Message>(send(user, id, body));
  const conversation = (user: TestUser, id: string) =>
    ok<Conversation>(api('get', `/v1/customer/conversations/${id}`, user));
  const messages = (
    user: TestUser,
    id: string,
    query: Record<string, unknown> = {},
  ) =>
    ok<Page<Message>>(
      api(
        'get',
        `/v1/customer/conversations/${id}/messages`,
        user,
        undefined,
        query,
      ),
    );
  const read = (user: TestUser, id: string, upToMessageId: string) =>
    api('post', `/v1/customer/conversations/${id}/read`, user, {
      upToMessageId,
    });
  const unread = (user: TestUser) =>
    ok<{ conversations: number; messages: number }>(
      api('get', '/v1/customer/chat/unread', user),
    );
  const listed = async (user: TestUser) =>
    (
      await ok<Page<Conversation>>(
        api('get', '/v1/customer/conversations', user, undefined, {
          limit: 50,
        }),
      )
    ).items;
  const block = (user: TestUser, otherId: string, action = 'block') =>
    api('post', `/v1/customer/users/${otherId}/${action}`, user);
  /** B1 opens L1 of S1 and sends one message. */
  async function chatOnL1(w: World) {
    const conv = await opened(A.B1, w.L1.id);
    const first = await sent(A.B1, conv.id, { body: 'هل البرسيم متوفر؟' });
    return { id: conv.id, first };
  }

  // Reports, admin.
  const report = (
    user: TestUser,
    targetType: string,
    targetId: string,
    reason = 'fraud',
    note: string | null = null,
  ) =>
    api('post', '/v1/customer/reports', user, {
      targetType,
      targetId,
      reason,
      note,
    });
  const reported = (
    user: TestUser,
    targetType: string,
    targetId: string,
    reason = 'fraud',
  ) => ok<Report>(report(user, targetType, targetId, reason), 201);
  const reportDetail = (id: string) =>
    ok<ReportDetail>(api('get', `/v1/admin/feed/reports/${id}`, M));
  const act = (id: string, body: Record<string, unknown>, by: TestUser = M) =>
    api('post', `/v1/admin/feed/reports/${id}/actions`, by, body);
  const transcript = (id: string, query: Record<string, unknown> = {}) =>
    api('get', `/v1/admin/feed/reports/${id}/transcript`, M, undefined, query);
  const ban = (user: TestUser, reason = 'احتيال متكرر') =>
    api('post', `/v1/admin/feed/users/${user.userId}/ban`, M, { reason });
  const unban = (user: TestUser) =>
    api('post', `/v1/admin/feed/users/${user.userId}/unban`, M, {});
  const apply = (user: TestUser, overrides: Record<string, unknown> = {}) =>
    api('post', '/v1/customer/feed/seller-applications', user, {
      businessName: `مؤسسة ${randomUUID().slice(0, 6)}`,
      city: RIYADH,
      typeIds: [types.alfalfa],
      notes: 'نبيع البرسيم والشعير',
      ...overrides,
    });
  const me = (user: TestUser) =>
    ok<FeedMe>(api('get', '/v1/customer/feed/me', user));
  const decide = (
    id: string,
    action: 'approve' | 'reject',
    body: object = {},
  ) =>
    api('post', `/v1/admin/feed/seller-applications/${id}/${action}`, M, body);
  const audits = (action: string, entityId?: string) =>
    prisma.auditLog.findMany({
      where: { action, ...(entityId === undefined ? {} : { entityId }) },
      orderBy: { number: 'asc' },
    });

  // Notifications and jobs.
  const outbox = (user: TestUser, kind: string) =>
    prisma.outboxEvent.findMany({
      where: {
        topic: 'notifications.transactional',
        AND: [
          { payload: { path: ['userId'], equals: user.userId } },
          { payload: { path: ['kind'], equals: kind } },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });
  /** Turns `user`'s facts of `kind` into inbox rows, then reads them as the user does. */
  async function inbox(user: TestUser, kind: string): Promise<Notice[]> {
    for (const event of await outbox(user, kind))
      if (event.processedAt === null)
        await app.get(MaterializeNotificationUseCase).execute(event.id);
    const page = await ok<Page<Notice>>(
      api('get', '/v1/customer/notifications', user, undefined, { limit: 50 }),
    );
    return page.items.filter((notice) => notice.type === kind);
  }
  /** Each inbox row also has a push delivery to the user's device and no SMS. */
  async function channelsOf(notices: Notice[]): Promise<string[]> {
    const rows = await prisma.notificationDelivery.findMany({
      where: { notificationId: { in: notices.map((notice) => notice.id) } },
      select: { channel: true },
    });
    return [...new Set(rows.map((row) => row.channel))].sort();
  }
  const expireJob = async () => {
    await app.get(ExpireFeedListingsUseCase).execute();
    await app.get(ExpireFeedBuyRequestsUseCase).execute();
  };
  const expiringJob = () =>
    app.get(NotifyExpiringFeedListingsUseCase).execute();

  // Sockets and pushes.
  async function presenceIs(userId: string, connected: boolean): Promise<void> {
    const started = Date.now();
    while ((await presence.isConnected(`user:${userId}`)) !== connected) {
      if (Date.now() - started > 5_000)
        throw new Error(
          `Presence of ${userId} never became ${String(connected)}`,
        );
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
  async function until(check: () => boolean, withinMs = 5_000): Promise<void> {
    const started = Date.now();
    while (!check()) {
      if (Date.now() - started > withinMs)
        throw new Error('A condition this suite waited for never held');
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
  function connect(
    token: string | undefined,
    target = url,
  ): Promise<{ socket: Socket; events: SocketEvent[]; error?: Error }> {
    const socket = io(target, {
      ...(token === undefined ? {} : { auth: { token } }),
      transports: ['websocket'],
      reconnection: false,
      timeout: 5_000,
    });
    sockets.push(socket);
    const events: SocketEvent[] = [];
    socket.onAny((name: string, payload: Record<string, unknown>) =>
      events.push({ name, payload }),
    );
    return new Promise((resolve) => {
      socket.once('connect', () => resolve({ socket, events }));
      socket.once('connect_error', (error) =>
        resolve({ socket, events, error }),
      );
    });
  }
  async function listen(user: TestUser, target = url): Promise<Listener> {
    const listener = await connect(user.accessToken, target);
    if (listener.error !== undefined) throw listener.error;
    await presenceIs(user.userId, true);
    return listener;
  }
  async function disconnect(listener: Listener, user: TestUser) {
    listener.socket.disconnect();
    await presenceIs(user.userId, false);
  }
  const named = (listener: Listener, name: string) =>
    listener.events.filter((event) => event.name === name);
  const chatEvents = (listener: Listener) =>
    listener.events.filter((event) => event.name.startsWith('chat.'));
  const pushesOf = (messageId: string) =>
    push.calls.filter((call) => call.notificationId === messageId);
  const pushDone = (messageId: string) =>
    until(() => pushJobsDone.has(messageId), 10_000);
  /** "Clock + 60 s" for the chat send limit: the window of `user`'s counter ends. */
  async function sendWindowPasses(
    user: TestUser,
    limit = 'chat-send',
  ): Promise<void> {
    const keys = rateLimitKeys(
      app.get<{ keyPrefix: string }>(redisConfig.KEY).keyPrefix,
      keyedRateLimitKey(limit, user.userId),
    );
    await app.get<Redis>(RATE_LIMIT_REDIS).del(keys.hits, keys.blocked);
  }

  async function moneyCounts(): Promise<Record<string, number>> {
    return {
      orders: await prisma.order.count(),
      payments: await prisma.payment.count(),
      ledger: await prisma.paymentLedgerEntry.count(),
      refunds: await prisma.refund.count(),
      orderRefunds: await prisma.orderRefund.count(),
      wallet: await prisma.walletTransaction.count(),
      vendorLedger: await prisma.vendorLedgerEntry.count(),
      payouts: await prisma.vendorPayout.count(),
    };
  }

  async function wipe(): Promise<void> {
    const userIds = actorIds();
    const mine = {
      OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }],
    };
    await prisma.chatMessage.deleteMany({ where: { conversation: mine } });
    await prisma.conversation.deleteMany({ where: mine });
    await prisma.userBlock.deleteMany({
      where: {
        OR: [{ blockerId: { in: userIds } }, { blockedId: { in: userIds } }],
      },
    });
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
    await prisma.user.updateMany({
      where: { id: { in: userIds } },
      data: {
        isFeedSeller: false,
        feedBanned: false,
        feedBannedAt: null,
        feedBanReason: null,
        feedBannedBy: null,
        feedBanReportId: null,
        disabledAt: null,
      },
    });
    await prisma.feedModerationActionLog.deleteMany({
      where: {
        OR: [{ actorId: M.userId }, { reportId: { in: reportIds } }],
      },
    });
    await prisma.feedReport.deleteMany({ where: { id: { in: reportIds } } });
    await prisma.notification.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.outboxEvent.deleteMany({
      where: {
        topic: 'notifications.transactional',
        OR: userIds.map((id) => ({
          payload: { path: ['userId'], equals: id },
        })),
      },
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
    await prisma.auditLog.deleteMany({
      where: { actorId: { in: [M.userId, N.userId] } },
    });
    await prisma.idempotencyKey.deleteMany({
      where: { key: { in: idempotencyKeys } },
    });
    await prisma.feedType.deleteMany({
      where: { id: { notIn: savedTypes.map((type) => type.id) } },
    });
    for (const type of savedTypes)
      await prisma.feedType.update({
        where: { id: type.id },
        data: {
          nameAr: type.nameAr,
          nameEn: type.nameEn,
          sortOrder: type.sortOrder,
          isHidden: type.isHidden,
        },
      });
    if (savedSettings !== null)
      await prisma.feedSettings.update({
        where: { singleton: true },
        data: savedSettings,
      });
    for (const user of Object.values(A)) {
      await sendWindowPasses(user);
      // The per-user upload limit (100 an hour): every row uploads its own images.
      await sendWindowPasses(user, 'media-upload-owner');
    }
    await setFlags({ feed: true, chat: true });
    push.calls.splice(0);
    clock.set(D0);
  }

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const overrides = [
      { provide: CLOCK, useValue: clock },
      { provide: SMS_PORTS, useValue: [sms] },
      { provide: STORAGE_PORT, useValue: storage },
      { provide: NOTIFICATION_PROVIDER, useValue: push },
    ];
    app = await createHttpApp({ overrides, workers: [ChatPushProcessor] });
    replica = await createHttpApp({ overrides });
    prisma = app.get(PrismaService);
    presence = app.get<RealtimePresence>(REALTIME_PRESENCE);
    journey = new VendorJourney(app, sms, storage);
    worker = app.get(ChatPushProcessor).worker;
    const done = (job: Job | undefined) => {
      const data = job?.data as { messageId?: string } | undefined;
      if (data?.messageId !== undefined) pushJobsDone.add(data.messageId);
    };
    worker.on('completed', done);
    worker.on('failed', done);
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings?.features ?? {};
    savedSettings = await prisma.feedSettings.findFirst({
      where: { singleton: true },
      select: {
        listingDays: true,
        expiringSoonHours: true,
        buyRequestDays: true,
        maxActiveListings: true,
      },
    });
    savedTypes = await prisma.feedType.findMany({
      select: {
        id: true,
        code: true,
        nameAr: true,
        nameEn: true,
        sortOrder: true,
        isHidden: true,
      },
    });
    for (const type of await prisma.feedType.findMany())
      types[type.code] = type.id;
    moneyBefore = await moneyCounts();
    await setFlags({ feed: true, chat: true });

    for (const key of Object.keys(NAMES) as ActorKey[]) {
      const user = await journey.customer(`feed-chat-${key}`);
      A[key] = user;
      await ok(
        api('patch', '/v1/customer/profile', user, { fullName: NAMES[key] }),
      );
      await ok(
        api('post', '/v1/customer/devices', user, {
          fcmToken: `feed-chat-${key}-${randomUUID()}`,
          platform: 'ios',
          appVersion: 'test',
        }),
        201,
      );
    }
    M = await journey.admin();
    const role = await prisma.staffRole.create({
      data: {
        nameAr: `دور ${randomUUID().slice(0, 6)}`,
        nameEn: `Role ${randomUUID().slice(0, 6)}`,
        permissions: ['orders'],
      },
    });
    staffRoleId = role.id;
    const staffPhone = journey.phone('feed-chat-N');
    const staffUser = await journey.signIn(staffPhone, 'customer');
    await prisma.userAccess.create({
      data: { userId: staffUser.userId, audience: 'admin' },
    });
    await prisma.staffMember.create({
      data: { userId: staffUser.userId, name: 'موظف بلا سوق', roleId: role.id },
    });
    N = await journey.signIn(staffPhone, 'admin');
    V = (await journey.approvedVendor('feed-chat-V')).owner;

    await app.listen(0);
    url = `http://127.0.0.1:${(app.getHttpServer() as { address(): AddressInfo }).address().port}/rt`;
    await replica.listen(0);
    replicaUrl = `http://127.0.0.1:${(replica.getHttpServer() as { address(): AddressInfo }).address().port}/rt`;
    clock.set(D0);
  });

  afterEach(async () => {
    for (const socket of sockets.splice(0)) socket.disconnect();
    if (worker?.isPaused()) await worker.resume();
    if (M !== undefined) await wipe();
  });

  afterAll(async () => {
    if (app === undefined) return;
    try {
      await worker.close();
      await app
        .get<Queue>(getQueueToken(QUEUE_NAMES.chatPush))
        .obliterate({ force: true });
      if (M !== undefined) await wipe();
      await prisma.media.deleteMany({ where: { id: { in: mediaIds } } });
      await prisma.device.deleteMany({ where: { userId: { in: actorIds() } } });
      if (N !== undefined)
        await prisma.staffMember.deleteMany({ where: { userId: N.userId } });
      if (staffRoleId !== undefined)
        await prisma.staffRole.delete({ where: { id: staffRoleId } });
      await prisma.$executeRaw`
        UPDATE "operations_settings"
        SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
        WHERE "singleton"`;
      await prisma.customerProfile.deleteMany({
        where: { userId: { in: actorIds() } },
      });
      await journey.cleanUp();
    } finally {
      await replica.close();
      await app.close();
    }
  });

  describe('headline journey', () => {
    it('JRN-01 seller applies → admin approves → seller posts → buyer browses near → chat → buyer reports → admin bans: the listing leaves browse, the seller can no longer post or send', async () => {
      const seller = A.S2;
      const application = await ok<Application>(apply(seller), 201);
      expect(application.status).toBe('pending');
      const approved = await ok<AdminApplication>(
        decide(application.id, 'approve'),
      );
      expect(approved.status).toBe('approved');
      expect((await me(seller)).sellerStatus).toBe('approved');

      const listing = await ok<MyListing>(
        postListing(
          seller,
          await listingBody('L1', { imageMediaIds: [await image(seller)] }),
        ),
        201,
      );
      const near = await browse({ near: NEAR, sort: 'nearest' });
      expect(near.items.map((item) => item.id)).toEqual([listing.id]);
      expect(near.items[0].distanceKm).not.toBeNull();

      const chat = await opened(A.B1, listing.id);
      const question = await sent(A.B1, chat.id, { body: 'كم سعر البالة؟' });
      await sent(seller, chat.id, { body: 'خمسة وعشرين ريال' });
      expect((await messages(A.B1, chat.id)).items).toHaveLength(2);

      const filed = await reported(A.B1, 'listing', listing.id);
      expect(filed.status).toBe('open');
      const banned = await ok<ReportDetail>(
        act(filed.id, { action: 'ban', note: 'احتيال في السعر' }),
      );
      expect(banned.status).toBe('actioned');

      expect(await browseIds()).toEqual([]);
      await listingGone(listing.id, 'seller_banned');
      await fails(
        postListing(
          seller,
          await listingBody('L2', { imageMediaIds: [await image(seller)] }),
        ),
        403,
        'FEED_BANNED',
      );
      await fails(send(seller, chat.id), 403, 'FEED_BANNED');
      expect((await messages(A.B1, chat.id)).items.map((m) => m.id)).toContain(
        question.id,
      );
    });
  });

  describe('Seller application (SEL)', () => {
    it('SEL-01 POST /v1/customer/feed/seller-applications with businessName, city, typeIds [T1], notes, no crNumber, no documentMediaId: 201 pending, crNumber null; /feed/me pending; is_feed_seller false', async () => {
      const application = await ok<Application>(
        apply(A.S2, { businessName: 'مؤسسة ناصر للأعلاف' }),
        201,
      );
      expect(application).toEqual({
        id: anyString,
        businessName: 'مؤسسة ناصر للأعلاف',
        crNumber: null,
        city: RIYADH,
        types: [
          {
            id: types.alfalfa,
            code: 'alfalfa',
            name: { ar: 'برسيم', en: 'Alfalfa' },
            ...(application.types[0]?.sortOrder === undefined
              ? {}
              : { sortOrder: 1 }),
          },
        ],
        documentMediaId: null,
        notes: 'نبيع البرسيم والشعير',
        status: 'pending',
        rejectionReasonCode: null,
        rejectionNote: null,
        createdAt: anyString,
        decidedAt: null,
      });
      const status = await me(A.S2);
      expect(status.sellerStatus).toBe('pending');
      expect(status.application).toEqual(application);
      const user = await prisma.user.findUniqueOrThrow({
        where: { id: A.S2.userId },
      });
      expect(user.isFeedSeller).toBe(false);
    });

    it('SEL-02 apply with crNumber 1010123456 and a ready feed.seller-document image as documentMediaId: 201 pending; both stored and returned; city free text, no cityId', async () => {
      const document = await image(A.S3, 'feed.seller-document');
      const application = await ok<Application>(
        apply(A.S3, {
          crNumber: '1010123456',
          documentMediaId: document,
          city: 'حائل',
        }),
        201,
      );
      expect(application).toMatchObject({
        status: 'pending',
        crNumber: '1010123456',
        documentMediaId: document,
        city: 'حائل',
      });
      expect(Object.keys(application)).not.toContain('cityId');
      const stored = await prisma.feedSellerApplication.findUniqueOrThrow({
        where: { id: application.id },
      });
      expect(stored).toMatchObject({
        crNumber: '1010123456',
        documentMediaId: document,
      });
      expect((await me(A.S3)).application).toEqual(application);
    });

    it('SEL-03 apply again while pending (same body; and a second time with a different body): 200 with the same pending application, unchanged; still one pending', async () => {
      const body = {
        businessName: 'مؤسسة الريان للأعلاف',
        crNumber: '1010123456',
      };
      const first = await ok<Application>(apply(A.S3, body), 201);
      expect(await ok<Application>(apply(A.S3, body))).toEqual(first);
      expect(
        await ok<Application>(
          apply(A.S3, { businessName: 'اسم آخر', city: 'جدة', crNumber: null }),
        ),
      ).toEqual(first);
      expect(
        await prisma.feedSellerApplication.count({
          where: { userId: A.S3.userId, status: 'pending' },
        }),
      ).toBe(1);
      expect(
        await prisma.feedSellerApplication.count({
          where: { userId: A.S3.userId },
        }),
      ).toBe(1);
    });

    it('SEL-04 two parallel apply calls: one application row; one 201, the other 200 with the same application', async () => {
      const [one, two] = await Promise.all([apply(A.B4), apply(A.B4)]);
      expect([one.status, two.status].sort()).toEqual([200, 201]);
      expect((one.body as Application).id).toBe((two.body as Application).id);
      expect(
        await prisma.feedSellerApplication.count({
          where: { userId: A.B4.userId },
        }),
      ).toBe(1);
    });

    it('SEL-05 missing businessName / city / typeIds; crNumber not 10 digits; notes > 500; a hidden type: 400 VALIDATION_FAILED (hidden type 422 FEED_TYPE_HIDDEN, details.typeId); no row', async () => {
      for (const field of ['businessName', 'city', 'typeIds']) {
        const body = {
          businessName: 'مؤسسة سلطان',
          city: RIYADH,
          typeIds: [types.alfalfa],
        } as Record<string, unknown>;
        delete body[field];
        await invalid(
          api('post', '/v1/customer/feed/seller-applications', A.B1, body),
          field,
        );
      }
      await invalid(apply(A.B1, { crNumber: '101012345' }), 'crNumber');
      await invalid(apply(A.B1, { crNumber: '10101234567' }), 'crNumber');
      await invalid(apply(A.B1, { notes: 'م'.repeat(501) }), 'notes');
      await ok(
        api('patch', `/v1/admin/feed/types/${types.corn}`, M, {
          isHidden: true,
        }),
      );
      await fails(
        apply(A.B1, { typeIds: [types.corn] }),
        422,
        'FEED_TYPE_HIDDEN',
        {
          typeId: types.corn,
        },
      );
      expect(
        await prisma.feedSellerApplication.count({
          where: { userId: A.B1.userId },
        }),
      ).toBe(0);
    });

    it('SEL-06 try to post a listing while pending: 403 FEED_SELLER_REQUIRED; no listing', async () => {
      await ok(apply(A.S3), 201);
      await fails(
        postListing(
          A.S3,
          await listingBody('L1', { imageMediaIds: [await image(A.S3)] }),
        ),
        403,
        'FEED_SELLER_REQUIRED',
      );
      expect(
        await prisma.feedListing.count({ where: { sellerId: A.S3.userId } }),
      ).toBe(0);
    });

    it('SEL-07 POST …/seller-applications/:id/approve with {}: 200 admin detail approved, applicant.isFeedSeller true, decidedBy M, allowedActions []; /feed/me approved; 1 push + inbox feed_seller_approved (route feed_seller); 1 audit row', async () => {
      const application = await ok<Application>(apply(A.S3), 201);
      const detail = await ok<AdminApplication>(
        decide(application.id, 'approve', {}),
      );
      expect(detail).toMatchObject({
        id: application.id,
        status: 'approved',
        applicant: { id: A.S3.userId, isFeedSeller: true },
        decidedBy: { id: M.userId },
        decidedAt: iso(D0),
        allowedActions: [],
      });
      expect(
        await ok<AdminApplication>(
          api('get', `/v1/admin/feed/seller-applications/${application.id}`, M),
        ),
      ).toEqual(detail);
      expect((await me(A.S3)).sellerStatus).toBe('approved');
      const notices = await inbox(A.S3, 'feed_seller_approved');
      expect(notices).toEqual([
        expect.objectContaining({
          titleAr: 'تم قبولك كبائع',
          titleEn: "You're a seller now",
          data: { route: 'feed_seller', id: application.id },
        }),
      ]);
      expect(await channelsOf(notices)).toEqual(['push']);
      const rows = await audits(
        'feed.seller_application.approved',
        application.id,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        actorId: M.userId,
        entity: 'feed_seller_application',
      });
    });

    it('SEL-08 the approved user posts a listing: 201, active', async () => {
      const application = await ok<Application>(apply(A.S3), 201);
      await ok(decide(application.id, 'approve'));
      const listing = await ok<MyListing>(
        postListing(
          A.S3,
          await listingBody('L1', { imageMediaIds: [await image(A.S3)] }),
        ),
        201,
      );
      expect(listing.status).toBe('active');
    });

    it('SEL-09 reject {reasonCode: incomplete_info, note}; then other with no note on another application: 200 rejected; /feed/me rejected with reason and note; isFeedSeller false; 1 push + inbox feed_seller_rejected; 1 audit row. other without note → 400', async () => {
      const application = await ok<Application>(apply(A.S2), 201);
      const detail = await ok<AdminApplication>(
        decide(application.id, 'reject', {
          reasonCode: 'incomplete_info',
          note: 'صورة السجل غير واضحة',
        }),
      );
      expect(detail).toMatchObject({
        status: 'rejected',
        rejectionReasonCode: 'incomplete_info',
        rejectionNote: 'صورة السجل غير واضحة',
        applicant: { isFeedSeller: false },
        allowedActions: [],
      });
      const status = await me(A.S2);
      expect(status.sellerStatus).toBe('rejected');
      expect(status.application).toMatchObject({
        rejectionReasonCode: 'incomplete_info',
        rejectionNote: 'صورة السجل غير واضحة',
      });
      expect(
        (await prisma.user.findUniqueOrThrow({ where: { id: A.S2.userId } }))
          .isFeedSeller,
      ).toBe(false);
      const notices = await inbox(A.S2, 'feed_seller_rejected');
      expect(notices).toEqual([
        expect.objectContaining({
          titleAr: 'طلب البائع',
          titleEn: 'Seller application',
          data: { route: 'feed_seller', id: application.id },
        }),
      ]);
      expect(await channelsOf(notices)).toEqual(['push']);
      expect(
        await audits('feed.seller_application.rejected', application.id),
      ).toHaveLength(1);

      const other = await ok<Application>(apply(A.B4), 201);
      await invalid(
        decide(other.id, 'reject', { reasonCode: 'other' }),
        'note',
      );
      expect(
        (
          await prisma.feedSellerApplication.findUniqueOrThrow({
            where: { id: other.id },
          })
        ).status,
      ).toBe('pending');
    });

    it('SEL-10 the rejected user tries to post: 403 FEED_SELLER_REQUIRED; no listing', async () => {
      const application = await ok<Application>(apply(A.S2), 201);
      await ok(
        decide(application.id, 'reject', { reasonCode: 'not_feed_business' }),
      );
      await fails(
        postListing(
          A.S2,
          await listingBody('L1', { imageMediaIds: [await image(A.S2)] }),
        ),
        403,
        'FEED_SELLER_REQUIRED',
      );
      expect(
        await prisma.feedListing.count({ where: { sellerId: A.S2.userId } }),
      ).toBe(0);
    });

    it('SEL-11 re-apply after reject: 201, a new pending row; /feed/me application is the new one; the rejected one keeps its reason in ?status=rejected', async () => {
      const first = await ok<Application>(apply(A.S2), 201);
      await ok(
        decide(first.id, 'reject', {
          reasonCode: 'incomplete_info',
          note: 'صورة السجل غير واضحة',
        }),
      );
      const second = await ok<Application>(apply(A.S2), 201);
      expect(second.id).not.toBe(first.id);
      expect(second.status).toBe('pending');
      expect((await me(A.S2)).application).toEqual(second);
      const rejected = await ok<Page<AdminApplication>>(
        api('get', '/v1/admin/feed/seller-applications', M, undefined, {
          status: 'rejected',
          limit: 50,
        }),
      );
      expect(rejected.items.find((item) => item.id === first.id)).toMatchObject(
        {
          status: 'rejected',
          rejectionReasonCode: 'incomplete_info',
          rejectionNote: 'صورة السجل غير واضحة',
        },
      );
    });

    it('SEL-12 approve or reject an already decided application, including a repeated approve: 409 SELLER_APPLICATION_NOT_PENDING (details.status); status unchanged', async () => {
      const approvedOne = await ok<Application>(apply(A.S3), 201);
      await ok(decide(approvedOne.id, 'approve'));
      const rejectedOne = await ok<Application>(apply(A.S2), 201);
      await ok(
        decide(rejectedOne.id, 'reject', { reasonCode: 'incomplete_info' }),
      );
      for (const [id, action, status] of [
        [approvedOne.id, 'approve', 'approved'],
        [approvedOne.id, 'reject', 'approved'],
        [rejectedOne.id, 'approve', 'rejected'],
        [rejectedOne.id, 'reject', 'rejected'],
      ] as const) {
        const body = await fails(
          decide(
            id,
            action,
            action === 'reject' ? { reasonCode: 'incomplete_info' } : {},
          ),
          409,
          'SELLER_APPLICATION_NOT_PENDING',
        );
        expect(body.details).toMatchObject({ status });
        expect(
          (
            await prisma.feedSellerApplication.findUniqueOrThrow({
              where: { id },
            })
          ).status,
        ).toBe(status);
      }
    });

    it('SEL-13 GET /v1/customer/feed/me: none (B1, application null) / pending (S2 after re-applying) / approved (S3, S1); listingCounts (zeros for a non-seller); maxActiveListings 20; feedBanned false', async () => {
      await world(['L1']);
      const first = await ok<Application>(apply(A.S2), 201);
      await ok(decide(first.id, 'reject', { reasonCode: 'incomplete_info' }));
      await ok(apply(A.S2), 201);
      const s3 = await ok<Application>(apply(A.S3), 201);
      await ok(decide(s3.id, 'approve'));

      expect(await me(A.B1)).toEqual({
        sellerStatus: 'none',
        isSeller: false,
        application: null,
        listingCounts: { active: 0, paused: 0, expired: 0, removed: 0 },
        maxActiveListings: 20,
        feedBanned: false,
      });
      expect(await me(A.S2)).toMatchObject({
        sellerStatus: 'pending',
        listingCounts: { active: 0, paused: 0, expired: 0, removed: 0 },
        maxActiveListings: 20,
        feedBanned: false,
      });
      expect(await me(A.S3)).toMatchObject({
        sellerStatus: 'approved',
        maxActiveListings: 20,
        feedBanned: false,
      });
      expect(await me(A.S1)).toMatchObject({
        sellerStatus: 'approved',
        isSeller: true,
        listingCounts: { active: 1, paused: 0, expired: 0, removed: 0 },
        maxActiveListings: 20,
        feedBanned: false,
      });
    });
  });

  describe('Listing life (LST)', () => {
    it('LST-01 POST /v1/customer/feed/my/listings with Idempotency-Key, body L1, at D0: 201 MyFeedListing active; expiresAt 2027-04-09T06:00:00.000Z; exact location; allowedActions [edit, pause, renew, delete]; pricePerKgHalalas 125', async () => {
      await approve(A.S1, 'S1');
      const body = await listingBody('L1');
      const listing = await ok<MyListing>(postListing(A.S1, body), 201);
      expect(listing).toMatchObject({
        status: 'active',
        title: SPEC.L1.title,
        quantity: 100,
        minOrderQuantity: 5,
        unit: 'bale',
        unitWeightKg: 20,
        priceHalalasPerUnit: 2_500,
        pricePerKgHalalas: 125,
        city: RIYADH,
        location: north(2),
        distanceKm: null,
        deliveryAvailable: true,
        deliveryNotes: 'داخل الرياض والخرج',
        expiresAt: '2027-04-09T06:00:00.000Z',
        createdAt: anyString,
        allowedActions: ['edit', 'pause', 'renew', 'delete'],
        viewsCount: 0,
        conversationsCount: 0,
        removedReasonCode: null,
        removedNote: null,
        type: {
          id: types.alfalfa,
          code: 'alfalfa',
          name: { ar: 'برسيم', en: 'Alfalfa' },
        },
        seller: { id: A.S1.userId, name: BUSINESS.S1, city: RIYADH },
      });
      expect(listing.images.map((i) => i.mediaId)).toEqual(body.imageMediaIds);
      expect(await myListing(A.S1, listing.id)).toEqual(listing);
    });

    it('LST-02 double-submit the same post with the same Idempotency-Key and body; then the same key with another body; then no key: one listing; 201 then 200 same body; 422 IDEMPOTENCY_KEY_REUSED; missing or non-uuid key 400 on Idempotency-Key', async () => {
      await approve(A.S1, 'S1');
      const body = await listingBody('L1');
      const key = randomUUID();
      const first = await ok<MyListing>(postListing(A.S1, body, key), 201);
      expect(await ok<MyListing>(postListing(A.S1, body, key), 200)).toEqual(
        first,
      );
      await fails(
        postListing(A.S1, { ...body, priceHalalasPerUnit: 9_999 }, key),
        422,
        'IDEMPOTENCY_KEY_REUSED',
      );
      await invalid(postListing(A.S1, body, null), 'Idempotency-Key');
      await invalid(postListing(A.S1, body, 'not-a-uuid'), 'Idempotency-Key');
      expect(
        await prisma.feedListing.count({ where: { sellerId: A.S1.userId } }),
      ).toBe(1);
    });

    it('LST-03 post with a hidden type; price 0, not an integer or > 100,000,000; an unknown unit; unitWeightKg with ton/kg; minOrderQuantity > quantity; 0 or 6 images; deliveryNotes without deliveryAvailable; a location outside Saudi Arabia; an unknown typeId: 422 FEED_TYPE_HIDDEN / 400 VALIDATION_FAILED; no listing', async () => {
      await approve(A.S1, 'S1');
      await ok(
        api('patch', `/v1/admin/feed/types/${types.corn}`, M, {
          isHidden: true,
        }),
      );
      await fails(
        postListing(A.S1, await listingBody('L3')),
        422,
        'FEED_TYPE_HIDDEN',
        { typeId: types.corn },
      );
      const six = [];
      for (let i = 0; i < 6; i += 1) six.push(await image(A.S1));
      const cases: [Record<string, unknown>, string][] = [
        [{ priceHalalasPerUnit: 0 }, 'priceHalalasPerUnit'],
        [{ priceHalalasPerUnit: 25.5 }, 'priceHalalasPerUnit'],
        [{ priceHalalasPerUnit: 100_000_001 }, 'priceHalalasPerUnit'],
        [{ unit: 'sack' }, 'unit'],
        [{ unit: 'ton', unitWeightKg: 20 }, 'unitWeightKg'],
        [{ unit: 'kg', unitWeightKg: 20 }, 'unitWeightKg'],
        [{ minOrderQuantity: 101 }, 'minOrderQuantity'],
        [{ imageMediaIds: [] }, 'imageMediaIds'],
        [{ imageMediaIds: six }, 'imageMediaIds'],
        [
          { deliveryAvailable: false, deliveryNotes: 'داخل الرياض' },
          'deliveryNotes',
        ],
        [{ location: { latitude: 40, longitude: 47 } }, 'location.latitude'],
        [{ typeId: randomUUID() }, 'typeId'],
      ];
      for (const [change, field] of cases)
        await invalid(
          postListing(A.S1, await listingBody('L1', change)),
          field,
        );
      expect(
        await prisma.feedListing.count({ where: { sellerId: A.S1.userId } }),
      ).toBe(0);
    });

    it('LST-04 PATCH …/my/listings/:id (price, quantity); then a typeId change to hidden T5: 200, still active, expiresAt unchanged; hidden type → 422 FEED_TYPE_HIDDEN', async () => {
      const { L1 } = await world(['L1']);
      clock.set(plus(DAY));
      const edited = await ok<MyListing>(
        api('patch', `/v1/customer/feed/my/listings/${L1.id}`, A.S1, {
          priceHalalasPerUnit: 2_600,
          quantity: 80,
        }),
      );
      expect(edited).toMatchObject({
        status: 'active',
        priceHalalasPerUnit: 2_600,
        quantity: 80,
        pricePerKgHalalas: 130,
        expiresAt: L1.expiresAt,
      });
      expect(await myListing(A.S1, L1.id)).toEqual(edited);
      await ok(
        api('patch', `/v1/admin/feed/types/${types.corn}`, M, {
          isHidden: true,
        }),
      );
      await fails(
        api('patch', `/v1/customer/feed/my/listings/${L1.id}`, A.S1, {
          typeId: types.corn,
        }),
        422,
        'FEED_TYPE_HIDDEN',
        { typeId: types.corn },
      );
      expect((await myListing(A.S1, L1.id)).type.code).toBe('alfalfa');
    });

    it('LST-05 POST …/:id/pause; pause again: 200 paused; gone from browse at once; public detail 404 FEED_LISTING_NOT_FOUND reason paused; second pause 200, no change', async () => {
      const { L1, L2 } = await world(['L1', 'L2']);
      const paused = await ok<MyListing>(listingAction(A.S1, L1.id, 'pause'));
      expect(paused.status).toBe('paused');
      expect(paused.allowedActions).toEqual([
        'edit',
        'resume',
        'renew',
        'delete',
      ]);
      expect(await myListing(A.S1, L1.id)).toEqual(paused);
      expect(await browseIds()).toEqual([L2.id]);
      await listingGone(L1.id, 'paused');
      expect(await ok<MyListing>(listingAction(A.S1, L1.id, 'pause'))).toEqual(
        paused,
      );
    });

    it('LST-06 POST …/:id/resume on a paused listing; resume again: 200 active; back in browse; expiresAt unchanged (the clock keeps running while paused); second resume 200, no change', async () => {
      const { L1 } = await world(['L1']);
      await ok(listingAction(A.S1, L1.id, 'pause'));
      clock.set(plus(3 * DAY));
      const resumed = await ok<MyListing>(listingAction(A.S1, L1.id, 'resume'));
      expect(resumed).toMatchObject({
        status: 'active',
        expiresAt: L1.expiresAt,
      });
      expect(await myListing(A.S1, L1.id)).toEqual(resumed);
      expect(await browseIds()).toEqual([L1.id]);
      expect(await ok<MyListing>(listingAction(A.S1, L1.id, 'resume'))).toEqual(
        resumed,
      );
    });

    it('LST-07 feed-expiring-soon at L1 expiresAt − 48 h (2027-04-07T06:00:00.000Z); once 1 ms earlier; run it again: earlier nothing; then 1 push + inbox feed_listing_expiring (route feed_listing, id L1); a rerun sends nothing; still active; paused L5 gets no push', async () => {
      const w = await world();
      clock.set(new Date('2027-04-07T05:59:59.999Z'));
      await expiringJob();
      expect(await outbox(A.S1, 'feed_listing_expiring')).toHaveLength(0);
      clock.set(new Date('2027-04-07T06:00:00.000Z'));
      await expiringJob();
      await expiringJob();
      const facts = (await outbox(A.S1, 'feed_listing_expiring')).filter(
        (event) =>
          (event.payload as { feedListingId?: string }).feedListingId ===
          w.L1.id,
      );
      expect(facts.map((event) => event.sourceKey)).toEqual([
        `feed-listing-expiring:${w.L1.id}:2027-04-09T06:00:00.000Z`,
      ]);
      const notices = (await inbox(A.S1, 'feed_listing_expiring')).filter(
        (notice) => notice.data.id === w.L1.id,
      );
      expect(notices).toHaveLength(1);
      expect(notices[0]).toMatchObject({
        titleAr: 'إعلانك قارب على الانتهاء',
        titleEn: 'Your listing ends soon',
        data: { route: 'feed_listing', id: w.L1.id },
      });
      expect(notices[0].bodyAr.startsWith(`«${SPEC.L1.title}» ينتهي `)).toBe(
        true,
      );
      expect(notices[0].bodyAr.endsWith('، جدّده ليبقى ظاهرًا')).toBe(true);
      expect(notices[0].bodyEn.startsWith(`"${SPEC.L1.title}" ends `)).toBe(
        true,
      );
      expect(notices[0].bodyEn.endsWith('. Renew it to keep it live')).toBe(
        true,
      );
      expect(await channelsOf(notices)).toEqual(['push']);
      expect((await myListing(A.S1, w.L1.id)).status).toBe('active');
      expect(
        (await outbox(A.S1, 'feed_listing_expiring')).filter(
          (event) =>
            (event.payload as { feedListingId?: string }).feedListingId ===
            w.L5.id,
        ),
      ).toHaveLength(0);
    });

    it('LST-08 renew L2 at 2027-04-08T06:00:00.000Z; run feed-expiring-soon at the new expiresAt − 48 h: 200 active; expiresAt 2027-05-08T06:00:00.000Z; createdAt unchanged (keeps its newest place); the push goes again at 2027-05-06T06:00:00.000Z', async () => {
      const w = await world();
      clock.set(new Date('2027-04-08T06:00:00.000Z'));
      await expiringJob();
      const renewed = await ok<MyListing>(
        listingAction(A.S1, w.L2.id, 'renew'),
      );
      expect(renewed).toMatchObject({
        status: 'active',
        expiresAt: '2027-05-08T06:00:00.000Z',
        createdAt: w.L2.createdAt,
      });
      expect(await myListing(A.S1, w.L2.id)).toEqual(renewed);
      expect(await browseIds()).toEqual(ids(w.L4, w.L3, w.L2, w.L1));
      clock.set(new Date('2027-05-06T05:59:59.999Z'));
      await expiringJob();
      const before = await outbox(A.S1, 'feed_listing_expiring');
      clock.set(new Date('2027-05-06T06:00:00.000Z'));
      await expiringJob();
      const keys = (await outbox(A.S1, 'feed_listing_expiring'))
        .map((event) => event.sourceKey)
        .filter((key) => key.includes(w.L2.id));
      expect(keys).toEqual([
        `feed-listing-expiring:${w.L2.id}:2027-04-09T06:01:00.000Z`,
        `feed-listing-expiring:${w.L2.id}:2027-05-08T06:00:00.000Z`,
      ]);
      expect(
        before.filter((event) => event.sourceKey.includes('2027-05-08')),
      ).toHaveLength(0);
    });

    it('LST-09 clock at 2027-04-09T06:00:00.001Z (L1 expiresAt + 1 ms), before the job: browse 200 without L1; public detail 404 reason expired; owner GET reads expired', async () => {
      const w = await world();
      clock.set(new Date('2027-04-09T06:00:00.001Z'));
      expect(await browseIds()).toEqual(ids(w.L4, w.L3, w.L2));
      await listingGone(w.L1.id, 'expired');
      expect((await myListing(A.S1, w.L1.id)).status).toBe('expired');
      expect(
        (await prisma.feedListing.findUniqueOrThrow({ where: { id: w.L1.id } }))
          .status,
      ).toBe('active');
    });

    it('LST-10 feed-expiry runs; run it again: L1 written expired; absent from browse, q and totalCount; 1 push + inbox feed_listing_expired; a rerun sends nothing; a paused listing past expiresAt turns expired with no push', async () => {
      const w = await world();
      clock.set(new Date('2027-04-09T06:10:00.000Z'));
      await expireJob();
      await expireJob();
      for (const key of ['L1', 'L5'] as const)
        expect(
          (
            await prisma.feedListing.findUniqueOrThrow({
              where: { id: w[key].id },
            })
          ).status,
        ).toBe('expired');
      const page = await browse();
      expect(page.items).toEqual([]);
      expect(page.totalCount).toBe(0);
      expect((await browse({ q: 'برسيم' })).totalCount).toBe(0);
      const facts = await outbox(A.S1, 'feed_listing_expired');
      const of = (id: string) =>
        facts.filter(
          (e) => (e.payload as { feedListingId?: string }).feedListingId === id,
        );
      expect(of(w.L1.id).map((e) => e.sourceKey)).toEqual([
        `feed-listing-expired:${w.L1.id}:2027-04-09T06:00:00.000Z`,
      ]);
      expect(of(w.L5.id)).toHaveLength(0);
      const notices = (await inbox(A.S1, 'feed_listing_expired')).filter(
        (notice) => notice.data.id === w.L1.id,
      );
      expect(notices).toEqual([
        expect.objectContaining({
          titleAr: 'انتهى إعلانك',
          bodyAr: `«${SPEC.L1.title}» لم يعد ظاهرًا، تقدر تجدّده من إعلاناتي`,
          titleEn: 'Your listing ended',
          bodyEn: `"${SPEC.L1.title}" is no longer live. Renew it from My listings`,
          data: { route: 'feed_listing', id: w.L1.id },
        }),
      ]);
      expect(await channelsOf(notices)).toEqual(['push']);
    });

    it('LST-11 renew the expired L1 at 2027-04-10T06:00:00.000Z: 200 active; expiresAt 2027-05-10T06:00:00.000Z; back in browse at its old createdAt place', async () => {
      const w = await world();
      clock.set(new Date('2027-04-10T06:00:00.000Z'));
      await expireJob();
      const renewed = await ok<MyListing>(
        listingAction(A.S1, w.L1.id, 'renew'),
      );
      expect(renewed).toMatchObject({
        status: 'active',
        expiresAt: '2027-05-10T06:00:00.000Z',
        createdAt: w.L1.createdAt,
      });
      expect(await myListing(A.S1, w.L1.id)).toEqual(renewed);
      await ok(listingAction(A.S1, w.L2.id, 'renew'));
      expect(await browseIds()).toEqual(ids(w.L2, w.L1));
    });

    it('LST-12 DELETE …/my/listings/:id; DELETE again; then pause it: 200 deleted (not a row delete); absent from browse and the owner list; owner GET 200 deleted; public 404 reason deleted; second DELETE 200 no change; pause 409 FEED_LISTING_ACTION_NOT_ALLOWED {status: deleted, action: pause}', async () => {
      const { L1, L2 } = await world(['L1', 'L2']);
      const deleted = await ok<MyListing>(listingAction(A.S1, L1.id, 'delete'));
      expect(deleted).toMatchObject({
        id: L1.id,
        status: 'deleted',
        allowedActions: [],
      });
      expect(await myListing(A.S1, L1.id)).toEqual(deleted);
      expect(await browseIds()).toEqual([L2.id]);
      const mine = await ok<Page<MyListing>>(
        api('get', '/v1/customer/feed/my/listings', A.S1),
      );
      expect(mine.items.map((item) => item.id)).toEqual([L2.id]);
      await listingGone(L1.id, 'deleted');
      expect(await ok<MyListing>(listingAction(A.S1, L1.id, 'delete'))).toEqual(
        deleted,
      );
      await fails(
        listingAction(A.S1, L1.id, 'pause'),
        409,
        'FEED_LISTING_ACTION_NOT_ALLOWED',
        {
          status: 'deleted',
          action: 'pause',
        },
      );
      expect(await prisma.feedListing.count({ where: { id: L1.id } })).toBe(1);
    });

    it('LST-13 conversations on a paused / expired / removed / deleted listing: old one 200 readable, context.available false, canSend false, context_unavailable; B1 re-opens → same; new by B2 → 409 FEED_LISTING_NOT_AVAILABLE (paused, expired), 404 FEED_LISTING_NOT_FOUND (removed, deleted); deleted card status removed; send → 409 CONVERSATION_READ_ONLY', async () => {
      await approve(A.S1, 'S1');
      const made: Record<
        string,
        { listing: MyListing; conv: string; msg: string }
      > = {};
      for (const state of ['paused', 'expired', 'removed', 'deleted']) {
        const listing = await postedAs(A.S1, 'L1', { title: `برسيم ${state}` });
        const conv = await opened(A.B1, listing.id);
        const msg = await sent(A.B1, conv.id);
        made[state] = { listing, conv: conv.id, msg: msg.id };
      }
      await ok(listingAction(A.S1, made.paused.listing.id, 'pause'));
      await prisma.feedListing.update({
        where: { id: made.expired.listing.id },
        data: { expiresAt: plus(-MIN) },
      });
      await ok(
        api(
          'post',
          `/v1/admin/feed/listings/${made.removed.listing.id}/remove`,
          M,
          {
            reasonCode: 'misleading',
            note: 'السعر لا يطابق الوصف',
          },
        ),
      );
      await ok(listingAction(A.S1, made.deleted.listing.id, 'delete'));

      for (const [state, { listing, conv, msg }] of Object.entries(made)) {
        const view = await conversation(A.B1, conv);
        expect(view).toMatchObject({
          id: conv,
          canSend: false,
          readOnlyReason: 'context_unavailable',
          context: {
            available: false,
            status: state === 'deleted' ? 'removed' : state,
          },
        });
        expect((await messages(A.B1, conv)).items.map((m) => m.id)).toEqual([
          msg,
        ]);
        expect((await ok<Conversation>(open(A.B1, listing.id))).id).toBe(conv);
        if (state === 'paused' || state === 'expired')
          await fails(
            open(A.B2, listing.id),
            409,
            'FEED_LISTING_NOT_AVAILABLE',
          );
        else await fails(open(A.B2, listing.id), 404, 'FEED_LISTING_NOT_FOUND');
        await fails(send(A.B1, conv), 409, 'CONVERSATION_READ_ONLY', {
          reason: 'context_unavailable',
        });
      }
      expect(
        await prisma.conversation.count({ where: { buyerId: A.B2.userId } }),
      ).toBe(0);
    });

    it('LST-14 admin remove {misleading, note}, then restore {}; remove twice; restore an active one: removed out of browse, owner sees reason, feed_listing_removed, audit; restore active (paused before → active; past expiresAt → expired), removed_* cleared, feed_listing_restored, audit; repeats 409 LISTING_ACTION_NOT_ALLOWED; admin detail uses quantity, images {mediaId, url}, unit code', async () => {
      const w = await world(['L1', 'L2', 'L5']);
      const remove = (id: string) =>
        api('post', `/v1/admin/feed/listings/${id}/remove`, M, {
          reasonCode: 'misleading',
          note: 'السعر لا يطابق الوصف',
        });
      const restore = (id: string) =>
        api('post', `/v1/admin/feed/listings/${id}/restore`, M, {});
      const removed = await ok<Record<string, unknown>>(remove(w.L1.id));
      expect(removed).toMatchObject({
        id: w.L1.id,
        status: 'removed',
        quantity: 100,
        unit: 'bale',
        removedReasonCode: 'misleading',
        removedNote: 'السعر لا يطابق الوصف',
        removedBy: { id: M.userId },
        allowedActions: ['restore'],
        images: [{ mediaId: w.L1.images[0].mediaId, url: w.L1.images[0].url }],
      });
      expect(
        await ok(api('get', `/v1/admin/feed/listings/${w.L1.id}`, M)),
      ).toEqual(removed);
      expect(await browseIds()).toEqual([w.L2.id]);
      expect(await myListing(A.S1, w.L1.id)).toMatchObject({
        status: 'removed',
        removedReasonCode: 'misleading',
        removedNote: 'السعر لا يطابق الوصف',
        allowedActions: [],
      });
      expect(await inbox(A.S1, 'feed_listing_removed')).toEqual([
        expect.objectContaining({
          titleAr: 'تم حذف إعلان',
          titleEn: 'Post removed',
          bodyAr: `تم حذف إعلانك «${SPEC.L1.title}»، افتحه لمعرفة السبب`,
          data: { route: 'feed_listing', id: w.L1.id },
        }),
      ]);
      expect(await audits('feed.listing.removed', w.L1.id)).toHaveLength(1);
      await fails(remove(w.L1.id), 409, 'LISTING_ACTION_NOT_ALLOWED');

      const restored = await ok<Record<string, unknown>>(restore(w.L1.id));
      expect(restored).toMatchObject({
        status: 'active',
        removedAt: null,
        removedReasonCode: null,
        removedNote: null,
      });
      expect(await browseIds()).toEqual(ids(w.L2, w.L1));
      expect(await inbox(A.S1, 'feed_listing_restored')).toEqual([
        expect.objectContaining({
          titleAr: 'رجع إعلانك',
          titleEn: 'Post restored',
          data: { route: 'feed_listing', id: w.L1.id },
        }),
      ]);
      expect(await audits('feed.listing.restored', w.L1.id)).toHaveLength(1);
      await fails(restore(w.L1.id), 409, 'LISTING_ACTION_NOT_ALLOWED');

      // Paused before the removal → back active.
      await ok(remove(w.L5.id));
      expect(await ok<{ status: string }>(restore(w.L5.id))).toMatchObject({
        status: 'active',
      });
      // Past expiresAt → expired.
      await ok(remove(w.L2.id));
      clock.set(new Date('2027-04-09T06:01:00.001Z'));
      expect(await ok<{ status: string }>(restore(w.L2.id))).toMatchObject({
        status: 'expired',
      });
    });
  });

  describe('Browse and filters (BRW)', () => {
    it('BRW-01 GET /v1/public/feed/listings with no filter: 200 {items, nextCursor, totalCount}; L4, L3, L2, L1 (newest), not paused L5; totalCount 4', async () => {
      const w = await world();
      const page = await ok<Page<Listing>>(
        api('get', '/v1/public/feed/listings'),
      );
      expect(page.items.map((item) => item.id)).toEqual(
        ids(w.L4, w.L3, w.L2, w.L1),
      );
      expect(page.nextCursor).toBeNull();
      expect(page.totalCount).toBe(4);
    });

    it('BRW-02 near=P0&sort=nearest: L1 (2 km), L4 (5 km), L2 (15 km), L3 (40 km); distanceKm ascending, rounded to 0.1 km; without near distanceKm null', async () => {
      const w = await world();
      const page = await browse({ near: NEAR, sort: 'nearest' });
      expect(page.items.map((item) => item.id)).toEqual(
        ids(w.L1, w.L4, w.L2, w.L3),
      );
      const distances = page.items.map((item) => item.distanceKm as number);
      expect(distances).toEqual([...distances].sort((a, b) => a - b));
      for (const [index, km] of [2, 5, 15, 40].entries()) {
        expect(Math.round(distances[index] * 10) / 10).toBe(distances[index]);
        // Measured from the rounded point (D-5, #975): 2-decimal rounding moves it up to
        // ~0.56 km north–south and ~0.51 km east–west here, so allow 1 km.
        expect(Math.abs(distances[index] - km)).toBeLessThan(1);
      }
      expect(
        (await browse()).items.every((item) => item.distanceKm === null),
      ).toBe(true);
    });

    it('BRW-03 sort=newest; sort=price_asc; sort=price_desc: by createdAt desc (L4, L3, L2, L1); by priceHalalasPerUnit asc (L4, L1, L2, L3) and desc (reverse)', async () => {
      const w = await world();
      expect(await browseIds({ sort: 'newest' })).toEqual(
        ids(w.L4, w.L3, w.L2, w.L1),
      );
      expect(await browseIds({ sort: 'price_asc' })).toEqual(
        ids(w.L4, w.L1, w.L2, w.L3),
      );
      expect(await browseIds({ sort: 'price_desc' })).toEqual(
        ids(w.L3, w.L2, w.L1, w.L4),
      );
    });

    it('BRW-04 typeId=<T1 id>: L4, L1 only', async () => {
      const w = await world();
      expect(await browseIds({ typeId: types.alfalfa })).toEqual(
        ids(w.L4, w.L1),
      );
    });

    it('BRW-05 priceMin=2300&priceMax=6000: L2 (6,000), L1 (2,500); bounds inclusive (L4 2,200 out)', async () => {
      const w = await world();
      expect(await browseIds({ priceMin: 2_300, priceMax: 6_000 })).toEqual(
        ids(w.L2, w.L1),
      );
      expect(await browseIds({ priceMin: 2_500, priceMax: 2_500 })).toEqual(
        ids(w.L1),
      );
    });

    it('BRW-06 city=الخرج; deliveryAvailable=true; q=برسيم and q=alfalfa: L3 only; L1 only; L4, L1 (newest)', async () => {
      const w = await world();
      expect(await browseIds({ city: KHARJ })).toEqual(ids(w.L3));
      expect(await browseIds({ deliveryAvailable: true })).toEqual(ids(w.L1));
      expect(await browseIds({ q: 'برسيم' })).toEqual(ids(w.L4, w.L1));
      expect(await browseIds({ q: 'alfalfa' })).toEqual(ids(w.L4, w.L1));
      expect(await browseIds({ q: 'ALFALFA' })).toEqual(ids(w.L4, w.L1));
    });

    it('BRW-07 pagination: limit=2, follow nextCursor to the end; insert a new listing between pages; reuse a cursor with another filter or sort: each listing exactly once, no gaps; totalCount ignores the cursor; last nextCursor null; a foreign cursor → 400 on cursor', async () => {
      const w = await world();
      const first = await browse({ limit: 2 });
      expect(first.items.map((item) => item.id)).toEqual(ids(w.L4, w.L3));
      expect(first.totalCount).toBe(4);
      clock.set(plus(10 * MIN));
      const extra = await postedAs(A.S1, 'L1', { title: 'برسيم جديد' });
      const second = await browse({ limit: 2, cursor: first.nextCursor });
      expect(second.items.map((item) => item.id)).toEqual(ids(w.L2, w.L1));
      expect(second.totalCount).toBe(5);
      expect(second.nextCursor).toBeNull();
      expect(ids(...first.items, ...second.items)).not.toContain(extra.id);
      await invalid(
        api('get', '/v1/public/feed/listings', null, undefined, {
          limit: 2,
          cursor: first.nextCursor,
          sort: 'price_asc',
        }),
        'cursor',
      );
      await invalid(
        api('get', '/v1/public/feed/listings', null, undefined, {
          limit: 2,
          cursor: first.nextCursor,
          typeId: types.alfalfa,
        }),
        'cursor',
      );
    });

    it('BRW-08 PATCH /v1/admin/feed/types/:id T5 {isHidden: true}: 200 AdminFeedType isHidden; gone from public types (still in admin includeHidden); L3 detail 200 with its name and in browse; new listing / request / application with T5 → 422 FEED_TYPE_HIDDEN; audit feed.type.updated', async () => {
      const w = await world();
      const hidden = await ok<AdminFeedType>(
        api('patch', `/v1/admin/feed/types/${types.corn}`, M, {
          isHidden: true,
        }),
      );
      expect(hidden).toMatchObject({
        id: types.corn,
        code: 'corn',
        isHidden: true,
      });
      const visible = await ok<{ items: FeedTypeBody[] }>(
        api('get', '/v1/public/feed/types'),
      );
      expect(visible.items.map((type) => type.code)).not.toContain('corn');
      const all = await ok<{ items: AdminFeedType[] }>(
        api('get', '/v1/admin/feed/types', M, undefined, {
          includeHidden: true,
        }),
      );
      expect(all.items.find((type) => type.code === 'corn')).toMatchObject({
        isHidden: true,
      });
      expect(await ok<Listing>(publicListing(w.L3.id))).toMatchObject({
        type: { code: 'corn', name: { ar: 'ذرة', en: 'Corn' } },
      });
      expect(await browseIds()).toContain(w.L3.id);
      const hiddenError = { typeId: types.corn };
      await fails(
        postListing(A.S1, await listingBody('L3')),
        422,
        'FEED_TYPE_HIDDEN',
        hiddenError,
      );
      await fails(
        postRequest(A.B1, requestBody({ typeId: types.corn })),
        422,
        'FEED_TYPE_HIDDEN',
        hiddenError,
      );
      await fails(
        apply(A.B2, { typeIds: [types.corn] }),
        422,
        'FEED_TYPE_HIDDEN',
        hiddenError,
      );
      expect(await audits('feed.type.updated', types.corn)).toHaveLength(1);
    });

    it('BRW-09 POST /v1/admin/feed/types {code: wheat-straw, name, sortOrder: 6}; PATCH a name and a sortOrder; POST the same code again; N tries both: 201 then 200; public types in the new order (sortOrder, then AR name) with AR/EN; existing listings show the new name; duplicate 409 FEED_TYPE_CODE_TAKEN; audits; N → 403 PERMISSION_DENIED', async () => {
      const w = await world(['L1', 'L2']);
      const body = {
        code: 'wheat-straw',
        name: { ar: 'تبن قمح', en: 'Wheat straw' },
        sortOrder: 6,
      };
      const created = await ok<AdminFeedType>(
        api('post', '/v1/admin/feed/types', M, body),
        201,
      );
      expect(created).toMatchObject({
        ...body,
        isHidden: false,
        activeListingsCount: 0,
      });
      const renamed = await ok<AdminFeedType>(
        api('patch', `/v1/admin/feed/types/${types.barley}`, M, {
          name: { ar: 'شعير مستورد', en: 'Imported barley' },
          sortOrder: 0,
        }),
      );
      expect(renamed).toMatchObject({
        name: { ar: 'شعير مستورد', en: 'Imported barley' },
        sortOrder: 0,
        activeListingsCount: 1,
      });
      const visible = await ok<{ items: FeedTypeBody[] }>(
        api('get', '/v1/public/feed/types'),
      );
      expect(visible.items.map((type) => type.code)).toEqual([
        'barley',
        'alfalfa',
        'concentrate',
        'straw',
        'corn',
        'wheat-straw',
      ]);
      expect(visible.items.at(-1)).toEqual({
        id: created.id,
        code: 'wheat-straw',
        name: { ar: 'تبن قمح', en: 'Wheat straw' },
        sortOrder: 6,
      });
      expect((await ok<Listing>(publicListing(w.L2.id))).type.name).toEqual({
        ar: 'شعير مستورد',
        en: 'Imported barley',
      });
      await fails(
        api('post', '/v1/admin/feed/types', M, body),
        409,
        'FEED_TYPE_CODE_TAKEN',
      );
      expect(await audits('feed.type.created', created.id)).toHaveLength(1);
      expect(await audits('feed.type.updated', types.barley)).toHaveLength(1);
      const denied = { permission: 'feed' };
      await fails(
        api('post', '/v1/admin/feed/types', N, {
          ...body,
          code: 'other-straw',
        }),
        403,
        'PERMISSION_DENIED',
        denied,
      );
      await fails(
        api('patch', `/v1/admin/feed/types/${types.barley}`, N, {
          sortOrder: 9,
        }),
        403,
        'PERMISSION_DENIED',
        denied,
      );
    });

    it('BRW-10 signed out: public listings, L1 detail, types, cities, buy requests 200; then apply, post a listing, post a buy request, respond, open a conversation, report, block: 401 UNAUTHORIZED each, nothing created', async () => {
      const w = await world();
      const request1 = await posted(A.B1);
      const page = await ok<Page<Listing>>(
        api('get', '/v1/public/feed/listings'),
      );
      expect(page.items.map((item) => item.id)).toEqual(
        ids(w.L4, w.L3, w.L2, w.L1),
      );
      await ok(publicListing(w.L1.id));
      await ok(api('get', '/v1/public/feed/types'));
      await ok(api('get', '/v1/public/feed/cities'));
      await ok(api('get', '/v1/public/feed/buy-requests'));
      const writes = [
        api('post', '/v1/customer/feed/seller-applications', null, {
          businessName: 'x',
        }),
        api('post', '/v1/customer/feed/my/listings', null, {}),
        api('post', '/v1/customer/feed/my/buy-requests', null, {}),
        api('post', `/v1/customer/feed/buy-requests/${request1.id}/respond`),
        api('post', '/v1/customer/conversations', null, {
          contextType: 'feed_listing',
          contextId: w.L1.id,
        }),
        api('post', '/v1/customer/reports', null, {
          targetType: 'listing',
          targetId: w.L1.id,
          reason: 'fraud',
        }),
        api('post', `/v1/customer/users/${A.S1.userId}/block`),
      ];
      for (const write of writes) await fails(write, 401, 'UNAUTHORIZED');
      expect(
        await prisma.conversation.count({ where: { sellerId: A.S1.userId } }),
      ).toBe(0);
      expect(
        await prisma.feedReport.count({ where: { targetId: w.L1.id } }),
      ).toBe(0);
    });

    it('BRW-11 L1 detail: public FeedListing (images, prices, pricePerKgHalalas 125, delivery, seller {id, name, city, sellerSince}) without seller.phone, location rounded to 2 decimals; signed-in FeedListingDetail adds seller.phone (E.164), isMine false, canChat true, block flags false; the owner gets isMine true, canChat false', async () => {
      const w = await world(['L1']);
      const pub = await ok<Listing>(publicListing(w.L1.id));
      expect(pub).toMatchObject({
        id: w.L1.id,
        priceHalalasPerUnit: 2_500,
        unit: 'bale',
        unitWeightKg: 20,
        pricePerKgHalalas: 125,
        deliveryAvailable: true,
        deliveryNotes: 'داخل الرياض والخرج',
        location: {
          latitude: Math.round(north(2).latitude * 100) / 100,
          longitude: Math.round(P0.longitude * 100) / 100,
        },
        images: w.L1.images,
      });
      expect(pub.seller).toEqual({
        id: A.S1.userId,
        name: BUSINESS.S1,
        city: RIYADH,
        sellerSince: iso(D0),
      });
      const signedIn = await ok<ListingDetail>(viewerListing(A.B2, w.L1.id));
      expect(signedIn).toMatchObject({
        isMine: false,
        canChat: true,
        blockedByMe: false,
        blockedMe: false,
        seller: { phone: A.S1.phone },
      });
      expect(signedIn.seller.phone).toMatch(/^\+9665\d{8}$/);
      expect(
        await ok<ListingDetail>(viewerListing(A.S1, w.L1.id)),
      ).toMatchObject({
        isMine: true,
        canChat: false,
      });
    });

    it('BRW-12 detail of an expired / paused / removed / deleted listing and an unknown id: public and signed-in 404 FEED_LISTING_NOT_FOUND reason expired / paused / removed / deleted / null (seller_banned after a ban); the owner on the customer route 200 except deleted, isMine true', async () => {
      await world(['L1', 'L4']);
      const states: Record<string, MyListing> = {};
      for (const state of ['expired', 'paused', 'removed', 'deleted'])
        states[state] = await postedAs(A.S1, 'L1', { title: `برسيم ${state}` });
      await prisma.feedListing.update({
        where: { id: states.expired.id },
        data: { expiresAt: plus(-MIN) },
      });
      await ok(listingAction(A.S1, states.paused.id, 'pause'));
      await ok(
        api('post', `/v1/admin/feed/listings/${states.removed.id}/remove`, M, {
          reasonCode: 'duplicate',
        }),
      );
      await ok(listingAction(A.S1, states.deleted.id, 'delete'));
      for (const [state, listing] of Object.entries(states)) {
        await listingGone(listing.id, state);
        await fails(
          viewerListing(A.B2, listing.id),
          404,
          'FEED_LISTING_NOT_FOUND',
          {
            reason: state,
          },
        );
        if (state === 'deleted')
          await fails(
            viewerListing(A.S1, listing.id),
            404,
            'FEED_LISTING_NOT_FOUND',
          );
        else
          expect(
            await ok<ListingDetail>(viewerListing(A.S1, listing.id)),
          ).toMatchObject({
            status: state,
            isMine: true,
          });
      }
      const unknown = randomUUID();
      await listingGone(unknown, null);
      await fails(viewerListing(A.B2, unknown), 404, 'FEED_LISTING_NOT_FOUND', {
        reason: null,
      });
      const xListing = (
        await prisma.feedListing.findFirstOrThrow({
          where: { sellerId: A.X.userId },
        })
      ).id;
      await ok(ban(A.X));
      await listingGone(xListing, 'seller_banned');
      await fails(
        viewerListing(A.B2, xListing),
        404,
        'FEED_LISTING_NOT_FOUND',
        {
          reason: 'seller_banned',
        },
      );
    });

    it('BRW-13 invalid near (bad format, outside lat 16–33 / lng 34–56), unknown sort, sort=nearest without near, priceMin > priceMax, limit 0 or 51, q of 1 character: 400 VALIDATION_FAILED', async () => {
      await world(['L1']);
      for (const [query, field] of [
        [{ near: 'riyadh' }, 'near'],
        [{ near: '40,46' }, 'near'],
        [{ near: '24.7,60' }, 'near'],
        [{ near: '15,46' }, 'near'],
        [{ sort: 'cheapest' }, 'sort'],
        [{ sort: 'nearest' }, 'near'],
        [{ priceMin: 6_000, priceMax: 2_000 }, 'priceMax'],
        [{ limit: 0 }, 'limit'],
        [{ limit: 51 }, 'limit'],
        [{ q: 'ب' }, 'q'],
      ] as [Record<string, unknown>, string][])
        await invalid(
          api('get', '/v1/public/feed/listings', null, undefined, query),
          field,
        );
    });
  });

  describe('Buy requests (BRQ)', () => {
    it('BRQ-01 POST …/my/buy-requests with Idempotency-Key «أحتاج برسيم» (T1, 5 ton, الرياض, neededBy 2027-03-15, notes) at D0; and one with no neededBy: 201 MyFeedBuyRequest open; expiresAt 2027-03-15T20:59:59.000Z; without neededBy 2027-03-24T06:00:00.000Z; allowedActions [edit, close]', async () => {
      const r1 = await posted(A.B1, {
        neededBy: '2027-03-15',
        budgetHalalasPerUnit: 185_000,
      });
      expect(r1).toMatchObject({
        status: 'open',
        quantity: 5,
        unit: 'ton',
        city: RIYADH,
        neededBy: '2027-03-15',
        notes: 'أحتاج برسيم',
        budgetHalalasPerUnit: 185_000,
        expiresAt: '2027-03-15T20:59:59.000Z',
        responsesCount: 0,
        allowedActions: ['edit', 'close'],
        createdAt: iso(D0),
      });
      const r2 = await posted(A.B1);
      expect(r2).toMatchObject({
        status: 'open',
        neededBy: null,
        expiresAt: '2027-03-24T06:00:00.000Z',
        allowedActions: ['edit', 'close'],
      });
      for (const r of [r1, r2])
        expect(
          await ok<BuyRequest>(
            api('get', `/v1/customer/feed/my/buy-requests/${r.id}`, A.B1),
          ),
        ).toEqual(r);
    });

    it('BRQ-02 double-submit the same post with the same key; then the same key with another body: one request only; another body → 422 IDEMPOTENCY_KEY_REUSED', async () => {
      const key = randomUUID();
      const body = requestBody();
      const first = await ok<BuyRequest>(postRequest(A.B1, body, key), 201);
      expect(await ok<BuyRequest>(postRequest(A.B1, body, key), 200)).toEqual(
        first,
      );
      await fails(
        postRequest(A.B1, { ...body, quantity: 9 }, key),
        422,
        'IDEMPOTENCY_KEY_REUSED',
      );
      expect(
        await prisma.feedBuyRequest.count({
          where: { requesterId: A.B1.userId },
        }),
      ).toBe(1);
    });

    it('BRQ-03 GET /v1/public/feed/buy-requests, limit=1, follow the cursor; sort=nearest&near=P0: 200 {items, nextCursor, totalCount}; open, not expired only; requester {firstName} only; responsesCount; requests without a location last', async () => {
      const far = await posted(A.B1, { location: north(30) });
      clock.set(plus(MIN));
      const none = await posted(A.B1);
      clock.set(plus(2 * MIN));
      const near = await posted(A.B1, { location: north(1) });
      clock.set(plus(3 * MIN));
      const closed = await posted(A.B1);
      await ok(
        api(
          'post',
          `/v1/customer/feed/my/buy-requests/${closed.id}/close`,
          A.B1,
        ),
      );
      const walked: BuyRequest[] = [];
      let cursor: string | null = null;
      do {
        const page: Page<BuyRequest> = await ok<Page<BuyRequest>>(
          api('get', '/v1/public/feed/buy-requests', null, undefined, {
            limit: 1,
            ...(cursor === null ? {} : { cursor }),
          }),
        );
        expect(page.totalCount).toBe(3);
        walked.push(...page.items);
        cursor = page.nextCursor;
      } while (cursor !== null);
      expect(ids(...walked)).toEqual(ids(near, none, far));
      for (const item of walked) {
        expect(item.requester).toEqual({ firstName: 'سلطان' });
        expect(item.responsesCount).toBe(0);
        expect(item.status).toBe('open');
      }
      const nearest = await board({ sort: 'nearest', near: NEAR });
      expect(ids(...nearest.items)).toEqual(ids(near, far, none));
      expect(nearest.items.at(-1)?.distanceKm).toBeNull();
    });

    it('BRQ-04 POST /v1/customer/feed/buy-requests/:id/respond (no body) on R1 by S1: 200 conversation (feed_buy_request, title null, myRole seller, counterpart B1, lastMessage null); request stays open; responsesCount 1; B1 gets 1 push + inbox feed_buy_request_responded (data.conversationId, #998)', async () => {
      await approve(A.S1, 'S1');
      const r1 = await posted(A.B1, { neededBy: '2027-03-15' });
      const conv = await ok<Conversation>(respond(A.S1, r1.id));
      expect(conv).toMatchObject({
        context: {
          type: 'feed_buy_request',
          id: r1.id,
          title: null,
          available: true,
          status: 'open',
          unit: 'ton',
          quantity: 5,
          typeName: { ar: 'برسيم', en: 'Alfalfa' },
        },
        myRole: 'seller',
        counterpart: { userId: A.B1.userId, name: NAMES.B1 },
        lastMessage: null,
        unreadCount: 0,
        canSend: true,
        readOnlyReason: null,
      });
      expect(await conversation(A.S1, conv.id)).toEqual(conv);
      const after = await ok<BuyRequest>(publicRequest(r1.id));
      expect(after).toMatchObject({ status: 'open', responsesCount: 1 });
      const notices = await inbox(A.B1, 'feed_buy_request_responded');
      expect(notices).toEqual([
        expect.objectContaining({
          titleAr: 'رد جديد على طلبك',
          bodyAr: 'بائع رد على طلبك «مطلوب 5 طن برسيم»، افتح المحادثة',
          titleEn: 'New reply to your request',
          bodyEn:
            'A seller replied to "Wanted: 5 tons of alfalfa". Open the chat',
          data: {
            route: 'feed_buy_request',
            id: r1.id,
            conversationId: conv.id,
          },
        }),
      ]);
      expect(await channelsOf(notices)).toEqual(['push']);
    });

    it('BRQ-05 respond again (same seller, same request), also two in parallel: 200, the same conversation id; one conversation; responsesCount 1; one push', async () => {
      await approve(A.S1, 'S1');
      const r1 = await posted(A.B1);
      const first = await ok<Conversation>(respond(A.S1, r1.id));
      expect(await ok<Conversation>(respond(A.S1, r1.id))).toEqual(first);
      const r2 = await posted(A.B1);
      const both = await Promise.all([
        respond(A.S1, r2.id),
        respond(A.S1, r2.id),
      ]);
      expect(both.map((res) => res.status)).toEqual([200, 200]);
      expect((both[0].body as Conversation).id).toBe(
        (both[1].body as Conversation).id,
      );
      for (const r of [r1, r2]) {
        expect(
          await prisma.conversation.count({ where: { contextId: r.id } }),
        ).toBe(1);
        expect((await ok<BuyRequest>(publicRequest(r.id))).responsesCount).toBe(
          1,
        );
      }
      expect(await outbox(A.B1, 'feed_buy_request_responded')).toHaveLength(2);
    });

    it('BRQ-06 respond as a non-seller (B2) / rejected applicant (S2): 403 FEED_SELLER_REQUIRED; no conversation', async () => {
      const r = await posted(A.B1);
      await fails(respond(A.B2, r.id), 403, 'FEED_SELLER_REQUIRED');
      const application = await ok<Application>(apply(A.S2), 201);
      await ok(
        decide(application.id, 'reject', { reasonCode: 'incomplete_info' }),
      );
      await fails(respond(A.S2, r.id), 403, 'FEED_SELLER_REQUIRED');
      expect(
        await prisma.conversation.count({ where: { contextId: r.id } }),
      ).toBe(0);
    });

    it('BRQ-07 respond while banned (X): 403 FEED_BANNED (before FEED_SELLER_REQUIRED); no conversation', async () => {
      await approve(A.X, 'X');
      const r = await posted(A.B1);
      await ok(ban(A.X));
      await fails(respond(A.X, r.id), 403, 'FEED_BANNED');
      await ok(ban(A.B2));
      await fails(respond(A.B2, r.id), 403, 'FEED_BANNED');
      expect(
        await prisma.conversation.count({ where: { contextId: r.id } }),
      ).toBe(0);
    });

    it('BRQ-08 S1 posts a request, then responds to it: 409 CONVERSATION_SELF; no conversation', async () => {
      await approve(A.S1, 'S1');
      const own = await posted(A.S1);
      await fails(respond(A.S1, own.id), 409, 'CONVERSATION_SELF');
      expect(
        await prisma.conversation.count({ where: { contextId: own.id } }),
      ).toBe(0);
    });

    it('BRQ-09 on R2: PATCH neededBy → 2027-03-20, then close, close again, then PATCH (no delete): PATCH 200 open, expiresAt 2027-03-20T20:59:59.000Z (from the original createdAt); close 200 closed, leaves the board; second close 200 no change; PATCH on closed 409 FEED_BUY_REQUEST_ACTION_NOT_ALLOWED; conversations read-only context_unavailable', async () => {
      await approve(A.S1, 'S1');
      const r2 = await posted(A.B1);
      const conv = await ok<Conversation>(respond(A.S1, r2.id));
      const path = `/v1/customer/feed/my/buy-requests/${r2.id}`;
      clock.set(plus(5 * DAY));
      const edited = await ok<BuyRequest>(
        api('patch', path, A.B1, { neededBy: '2027-03-20' }),
      );
      expect(edited).toMatchObject({
        status: 'open',
        expiresAt: '2027-03-20T20:59:59.000Z',
      });
      expect(await ok<BuyRequest>(api('get', path, A.B1))).toEqual(edited);
      const unbounded = await ok<BuyRequest>(
        api('patch', path, A.B1, { neededBy: null }),
      );
      expect(unbounded.expiresAt).toBe('2027-03-24T06:00:00.000Z');
      const closed = await ok<BuyRequest>(api('post', `${path}/close`, A.B1));
      expect(closed).toMatchObject({ status: 'closed', allowedActions: [] });
      expect((await board()).items).toEqual([]);
      expect(await ok<BuyRequest>(api('post', `${path}/close`, A.B1))).toEqual(
        closed,
      );
      await fails(
        api('patch', path, A.B1, { quantity: 7 }),
        409,
        'FEED_BUY_REQUEST_ACTION_NOT_ALLOWED',
      );
      expect(await conversation(A.S1, conv.id)).toMatchObject({
        canSend: false,
        readOnlyReason: 'context_unavailable',
        context: { status: 'closed', available: false },
      });
      await messages(A.B1, conv.id);
    });

    it('BRQ-10 R1 at 2027-03-15T21:00:00.000Z: before the job absent from the board, public 404 FEED_BUY_REQUEST_NOT_FOUND reason expired, owner reads expired; the job writes expired (no push); a new seller’s respond → 409 FEED_BUY_REQUEST_CLOSED status expired', async () => {
      await approve(A.S3, 'S3');
      const r1 = await posted(A.B1, { neededBy: '2027-03-15' });
      clock.set(new Date('2027-03-15T21:00:00.000Z'));
      expect((await board()).items).toEqual([]);
      await fails(publicRequest(r1.id), 404, 'FEED_BUY_REQUEST_NOT_FOUND', {
        reason: 'expired',
      });
      expect(
        (
          await ok<BuyRequest>(
            api('get', `/v1/customer/feed/my/buy-requests/${r1.id}`, A.B1),
          )
        ).status,
      ).toBe('expired');
      await expireJob();
      expect(
        (
          await prisma.feedBuyRequest.findUniqueOrThrow({
            where: { id: r1.id },
          })
        ).status,
      ).toBe('expired');
      const facts = await prisma.outboxEvent.count({
        where: { payload: { path: ['feedBuyRequestId'], equals: r1.id } },
      });
      expect(facts).toBe(0);
      await fails(respond(A.S3, r1.id), 409, 'FEED_BUY_REQUEST_CLOSED', {
        status: 'expired',
      });
    });

    it('BRQ-11 respond to a closed / expired request: a new seller → 409 FEED_BUY_REQUEST_CLOSED (details.status); S1 who already responded → 200 the existing conversation; removed or unknown → 404 FEED_BUY_REQUEST_NOT_FOUND', async () => {
      await approve(A.S1, 'S1');
      await approve(A.S3, 'S3');
      const r1 = await posted(A.B1, { neededBy: '2027-03-15' });
      const closing = await posted(A.B1);
      const removing = await posted(A.B1);
      const s1Conv = await ok<Conversation>(respond(A.S1, r1.id));
      const s1Closed = await ok<Conversation>(respond(A.S1, closing.id));
      await ok(
        api(
          'post',
          `/v1/customer/feed/my/buy-requests/${closing.id}/close`,
          A.B1,
        ),
      );
      await ok(
        api('post', `/v1/admin/feed/buy-requests/${removing.id}/remove`, M, {
          reasonCode: 'duplicate',
        }),
      );
      clock.set(new Date('2027-03-15T21:00:00.000Z'));
      await fails(respond(A.S3, r1.id), 409, 'FEED_BUY_REQUEST_CLOSED', {
        status: 'expired',
      });
      await fails(respond(A.S3, closing.id), 409, 'FEED_BUY_REQUEST_CLOSED', {
        status: 'closed',
      });
      expect((await ok<Conversation>(respond(A.S1, r1.id))).id).toBe(s1Conv.id);
      expect((await ok<Conversation>(respond(A.S1, closing.id))).id).toBe(
        s1Closed.id,
      );
      await fails(
        respond(A.S3, removing.id),
        404,
        'FEED_BUY_REQUEST_NOT_FOUND',
      );
      await fails(
        respond(A.S3, randomUUID()),
        404,
        'FEED_BUY_REQUEST_NOT_FOUND',
      );
    });
  });

  describe('Chat (CHT)', () => {
    it('CHT-01 open POST /v1/customer/conversations {contextType: feed_listing, contextId: L1}: 200; myRole buyer, counterpart S1, L1 card (available), lastMessage null, lastMessageAt = createdAt, unreadCount 0, canSend true, readOnlyReason null; in neither list yet', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      expect(conv).toEqual({
        id: anyString,
        context: {
          type: 'feed_listing',
          id: w.L1.id,
          title: SPEC.L1.title,
          typeName: { ar: 'برسيم', en: 'Alfalfa' },
          quantity: 100,
          imageUrl: w.L1.images[0].url,
          status: 'active',
          available: true,
          priceHalalasPerUnit: 2_500,
          unit: 'bale',
          unitWeightKg: 20,
        },
        myRole: 'buyer',
        counterpart: { userId: A.S1.userId, name: NAMES.S1 },
        lastMessage: null,
        unreadCount: 0,
        counterpartReadUpToMessageId: null,
        blockedByMe: false,
        blockedMe: false,
        canSend: true,
        readOnlyReason: null,
        lastMessageAt: conv.createdAt,
        createdAt: anyString,
      });
      expect(await conversation(A.B1, conv.id)).toEqual(conv);
      expect(await listed(A.B1)).toEqual([]);
      expect(await listed(A.S1)).toEqual([]);
    });

    it('CHT-02 open it again; and two parallel opens: 200 with the same id and body every time; exactly one row', async () => {
      const w = await world(['L1']);
      const first = await opened(A.B1, w.L1.id);
      expect(await opened(A.B1, w.L1.id)).toEqual(first);
      const both = await Promise.all([
        open(A.B2, w.L1.id),
        open(A.B2, w.L1.id),
      ]);
      expect(both.map((res) => res.status)).toEqual([200, 200]);
      expect(both[1].body).toEqual(both[0].body);
      expect(
        await prisma.conversation.count({
          where: { contextId: w.L1.id, buyerId: A.B1.userId },
        }),
      ).toBe(1);
      expect(
        await prisma.conversation.count({
          where: { contextId: w.L1.id, buyerId: A.B2.userId },
        }),
      ).toBe(1);
    });

    it('CHT-03 the same pair with another context (L2; S1 responds to B1’s R1): a separate conversation per context; the buy-request one has myRole seller for S1', async () => {
      const w = await world(['L1', 'L2']);
      const onL1 = await opened(A.B1, w.L1.id);
      const onL2 = await opened(A.B1, w.L2.id);
      const r1 = await posted(A.B1);
      const onR1 = await ok<Conversation>(respond(A.S1, r1.id));
      expect(new Set([onL1.id, onL2.id, onR1.id]).size).toBe(3);
      expect(onR1.myRole).toBe('seller');
      expect((await conversation(A.B1, onR1.id)).myRole).toBe('buyer');
      expect((await conversation(A.S1, onL2.id)).myRole).toBe('seller');
    });

    it('CHT-04 seller opens on own listing: 409 CONVERSATION_SELF; no row', async () => {
      const w = await world(['L1']);
      await fails(open(A.S1, w.L1.id), 409, 'CONVERSATION_SELF');
      expect(
        await prisma.conversation.count({ where: { contextId: w.L1.id } }),
      ).toBe(0);
    });

    it('CHT-05 bad contextType; non-UUID contextId; unknown contextId (feed_listing, then feed_buy_request): 400; 400; 404 FEED_LISTING_NOT_FOUND / 404 FEED_BUY_REQUEST_NOT_FOUND', async () => {
      await world(['L1']);
      await invalid(open(A.B1, randomUUID(), 'feed_post'), 'contextType');
      await invalid(open(A.B1, 'not-a-uuid'), 'contextId');
      await fails(open(A.B1, randomUUID()), 404, 'FEED_LISTING_NOT_FOUND');
      await fails(
        open(A.B1, randomUUID(), 'feed_buy_request'),
        404,
        'FEED_BUY_REQUEST_NOT_FOUND',
      );
    });

    it('CHT-06 send text POST …/:id/messages {clientMessageId, type: text, body}: 200 message (sentByMe, readAt null, server createdAt); lastMessageAt = createdAt; in both lists; S1 unreadCount 1 and unread {conversations: 1, messages: 1}', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      clock.set(plus(MIN));
      const clientMessageId = randomUUID();
      const message = await sent(A.B1, conv.id, {
        clientMessageId,
        body: 'هل البرسيم متوفر؟',
      });
      expect(message).toEqual({
        id: anyString,
        conversationId: conv.id,
        clientMessageId,
        senderId: A.B1.userId,
        sentByMe: true,
        type: 'text',
        body: 'هل البرسيم متوفر؟',
        image: null,
        readAt: null,
        createdAt: iso(plus(MIN)),
      });
      expect(
        await ok(
          api(
            'get',
            `/v1/customer/conversations/${conv.id}/messages/${message.id}`,
            A.B1,
          ),
        ),
      ).toEqual(message);
      expect((await conversation(A.B1, conv.id)).lastMessageAt).toBe(
        message.createdAt,
      );
      expect((await listed(A.B1)).map((c) => c.id)).toEqual([conv.id]);
      expect((await listed(A.S1)).map((c) => c.id)).toEqual([conv.id]);
      expect((await conversation(A.S1, conv.id)).unreadCount).toBe(1);
      expect(await unread(A.S1)).toEqual({ conversations: 1, messages: 1 });
    });

    it('CHT-07 send a phone number «0551234567» and a link: 200; body stored and delivered unchanged', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      const text = 'كلمني على 0551234567 أو شوف https://example.com/barseem';
      const message = await sent(A.B1, conv.id, { body: text });
      expect(message.body).toBe(text);
      const seen = await ok<Message>(
        api(
          'get',
          `/v1/customer/conversations/${conv.id}/messages/${message.id}`,
          A.S1,
        ),
      );
      expect(seen.body).toBe(text);
      expect(
        (
          await prisma.chatMessage.findUniqueOrThrow({
            where: { id: message.id },
          })
        ).body,
      ).toBe(text);
    });

    it('CHT-08 same clientMessageId twice (second with another body): second 200 with the first stored message; one row; one chat.message event; one push', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      const own = await listen(A.B1);
      const clientMessageId = randomUUID();
      const first = await sent(A.B1, conv.id, {
        clientMessageId,
        body: 'الأصل',
      });
      expect(
        await sent(A.B1, conv.id, { clientMessageId, body: 'مختلف' }),
      ).toEqual(first);
      const next = await sent(A.B1, conv.id);
      await until(() => named(own, 'chat.message').length === 2);
      expect(
        named(own, 'chat.message').map(
          (e) => (e.payload.message as Message).id,
        ),
      ).toEqual([first.id, next.id]);
      expect(
        await prisma.chatMessage.count({
          where: { conversationId: conv.id, clientMessageId },
        }),
      ).toBe(1);
      await pushDone(first.id);
      expect(pushesOf(first.id)).toHaveLength(1);
    });

    it('CHT-09 image: POST /v1/customer/media/uploads {purpose: chat.image} → storage POST → confirm, then send {type: image, mediaId, body?}: 200; private file; image {url, expiresAt, contentType} valid 300 s; GET …/messages/:messageId gives a fresh signed URL; empty caption → body null', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      const photo = await image(A.B1, 'chat.image');
      const before = Date.now();
      const message = await sent(A.B1, conv.id, {
        type: 'image',
        mediaId: photo,
        body: 'هذي صورة الحزمة',
      });
      expect(message).toMatchObject({
        type: 'image',
        body: 'هذي صورة الحزمة',
        image: { contentType: 'image/png', url: anyString },
      });
      const lifetime = new Date(message.image!.expiresAt).getTime() - before;
      expect(lifetime).toBeGreaterThan(295_000);
      expect(lifetime).toBeLessThanOrEqual(305_000);
      expect(
        (await prisma.media.findUniqueOrThrow({ where: { id: photo } }))
          .visibility,
      ).toBe('private');
      const again = await ok<Message>(
        api(
          'get',
          `/v1/customer/conversations/${conv.id}/messages/${message.id}`,
          A.S1,
        ),
      );
      expect(again.image).toMatchObject({ contentType: 'image/png' });
      expect(new Date(again.image!.expiresAt).getTime()).toBeGreaterThanOrEqual(
        new Date(message.image!.expiresAt).getTime(),
      );
      const bare = await sent(A.B1, conv.id, {
        type: 'image',
        mediaId: await image(A.B1, 'chat.image'),
        body: '',
      });
      expect(bare.body).toBeNull();
    });

    it('CHT-10 read the image as a non-participant (GET …/:id/messages/:messageId): 404 NOT_FOUND; the only URL is the signed, expiring one of the private bucket (the storage’s own refusal of an unsigned or expired URL is MinIO’s, not checked here: the suite runs on the fake storage)', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      const photo = await image(A.B1, 'chat.image');
      const message = await sent(A.B1, conv.id, {
        type: 'image',
        mediaId: photo,
      });
      await fails(
        api(
          'get',
          `/v1/customer/conversations/${conv.id}/messages/${message.id}`,
          A.B2,
        ),
        404,
        'NOT_FOUND',
      );
      const row = await prisma.media.findUniqueOrThrow({
        where: { id: photo },
      });
      expect(row.visibility).toBe('private');
      expect(message.image!.url).toContain(
        `${row.bucket}/${row.objectKey}?expires=`,
      );
    });

    it('CHT-11 a chat.image of another type (gif) / over 10 MB; real content not the declared type: 415 MEDIA_CONTENT_TYPE_NOT_ALLOWED (allowed jpeg/png/webp), no ticket; over 10 MB refused by the storage, and at confirm 422 MEDIA_UPLOAD_REJECTED TOO_LARGE; wrong content 422 MEDIA_UPLOAD_REJECTED; no message', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      const mediaBefore = await prisma.media.count({
        where: { ownerId: A.B1.userId },
      });
      await fails(
        api('post', '/v1/customer/media/uploads', A.B1, {
          purpose: 'chat.image',
          contentType: 'image/gif',
        }),
        415,
        'MEDIA_CONTENT_TYPE_NOT_ALLOWED',
        expect.objectContaining({
          allowed: ['image/jpeg', 'image/png', 'image/webp'],
        }),
      );
      expect(
        await prisma.media.count({ where: { ownerId: A.B1.userId } }),
      ).toBe(mediaBefore);

      const big = new Uint8Array(10 * 1024 * 1024 + 1);
      big.set(FILE_STARTS.png);
      const large = await ticket(A.B1, 'chat.image');
      expect(
        storage.upload(
          {
            url: large.url,
            fields: large.fields,
            expiresAt: new Date(large.expiresAt),
          },
          { bytes: big, contentType: 'image/png' },
        ),
      ).toEqual({ accepted: false, code: 'EntityTooLarge' });
      // A file that still reaches confirm (written past the policy).
      storage.putObject(
        { bucket: large.fields.bucket, key: large.fields.key },
        big,
        'image/png',
      );
      const tooLarge = await fails(
        api('post', `/v1/customer/media/${large.mediaId}/confirm`, A.B1),
        422,
        'MEDIA_UPLOAD_REJECTED',
      );
      expect(tooLarge.details).toMatchObject({ reason: 'TOO_LARGE' });

      const fake = await ticket(A.B1, 'chat.image');
      const pdf = new Uint8Array(1_024);
      pdf.set(FILE_STARTS.pdf);
      storage.upload(
        {
          url: fake.url,
          fields: fake.fields,
          expiresAt: new Date(fake.expiresAt),
        },
        { bytes: pdf, contentType: 'image/png' },
      );
      const mismatch = await fails(
        api('post', `/v1/customer/media/${fake.mediaId}/confirm`, A.B1),
        422,
        'MEDIA_UPLOAD_REJECTED',
      );
      expect(['TYPE_NOT_ALLOWED', 'CONTENT_TYPE_MISMATCH']).toContain(
        (mismatch.details as { reason: string }).reason,
      );
      for (const mediaId of [large.mediaId, fake.mediaId])
        await invalid(
          send(A.B1, conv.id, { type: 'image', mediaId }),
          'mediaId',
        );
      expect(
        await prisma.chatMessage.count({ where: { conversationId: conv.id } }),
      ).toBe(0);
    });

    it('CHT-12 history GET …/:id/messages?cursor&limit=5: 200 newest first; walking nextCursor returns every message once; nextCursor null on the last page', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      const sentIds: string[] = [];
      for (let i = 0; i < 12; i += 1)
        sentIds.push(
          (
            await sent(i % 2 === 0 ? A.B1 : A.S1, conv.id, {
              body: `رسالة ${i}`,
            })
          ).id,
        );
      const walked: string[] = [];
      let cursor: string | null = null;
      let pages = 0;
      do {
        const page: Page<Message> = await messages(A.S1, conv.id, {
          limit: 5,
          ...(cursor === null ? {} : { cursor }),
        });
        walked.push(...page.items.map((m) => m.id));
        cursor = page.nextCursor;
        pages += 1;
      } while (cursor !== null);
      expect(pages).toBe(3);
      expect(walked).toEqual([...sentIds].reverse());
    });

    it('CHT-13 conversation list GET /v1/customer/conversations (S1): only conversations with a message, newest lastMessageAt first; each with context (title, imageUrl, typeName, price, unit), lastMessage, unreadCount, counterpart.name', async () => {
      const w = await world(['L1', 'L2']);
      const a = await opened(A.B1, w.L1.id);
      const b = await opened(A.B2, w.L2.id);
      await opened(A.B2, w.L1.id); // empty: in no list
      clock.set(plus(MIN));
      await sent(A.B1, a.id);
      clock.set(plus(2 * MIN));
      const last = await sent(A.B2, b.id, { body: 'كم الكيس؟' });
      const items = await listed(A.S1);
      expect(items.map((c) => c.id)).toEqual([b.id, a.id]);
      expect(items[0]).toMatchObject({
        context: {
          title: SPEC.L2.title,
          imageUrl: w.L2.images[0].url,
          typeName: { ar: 'شعير', en: 'Barley' },
          priceHalalasPerUnit: 6_000,
          unit: 'bag',
        },
        lastMessage: {
          id: last.id,
          type: 'text',
          body: 'كم الكيس؟',
          sentByMe: false,
        },
        unreadCount: 1,
        counterpart: { userId: A.B2.userId, name: NAMES.B2 },
        lastMessageAt: last.createdAt,
      });
    });

    it('CHT-14 read POST …/:id/read {upToMessageId} (S1): 200 conversation; B1’s messages get readAt; unreadCount 0, badge drops; both get chat.read; B1 sees counterpartReadUpToMessageId; a repeat changes nothing and sends no event', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      const one = await sent(A.B1, conv.id);
      const two = await sent(A.B1, conv.id);
      const buyerSocket = await listen(A.B1);
      const sellerSocket = await listen(A.S1, replicaUrl);
      expect(await unread(A.S1)).toEqual({ conversations: 1, messages: 2 });
      const after = await ok<Conversation>(read(A.S1, conv.id, two.id));
      expect(after.unreadCount).toBe(0);
      expect(await conversation(A.S1, conv.id)).toEqual(after);
      expect(await unread(A.S1)).toEqual({ conversations: 0, messages: 0 });
      await until(
        () =>
          named(buyerSocket, 'chat.read').length === 1 &&
          named(sellerSocket, 'chat.read').length === 1,
      );
      expect(named(buyerSocket, 'chat.read')[0].payload).toEqual({
        conversationId: conv.id,
        readerId: A.S1.userId,
        upToMessageId: two.id,
        readAt: anyString,
      });
      const seen = await messages(A.B1, conv.id);
      expect(
        seen.items
          .filter((m) => [one.id, two.id].includes(m.id))
          .every((m) => m.readAt !== null),
      ).toBe(true);
      expect(
        (await conversation(A.B1, conv.id)).counterpartReadUpToMessageId,
      ).toBe(two.id);
      await ok(read(A.S1, conv.id, two.id));
      const marker = await sent(A.B1, conv.id);
      await until(() =>
        named(sellerSocket, 'chat.message').some(
          (e) => (e.payload.message as Message).id === marker.id,
        ),
      );
      expect(named(sellerSocket, 'chat.read')).toHaveLength(1);
      expect(named(buyerSocket, 'chat.read')).toHaveLength(1);
    });

    it('CHT-15 30 messages inside 60 s (over two conversations), then the 31st: 30 × 200; 31st → 429 RATE_LIMITED with Retry-After (seconds); nothing stored', async () => {
      const w = await world(['L1', 'L2']);
      const a = await opened(A.B1, w.L1.id);
      const b = await opened(A.B1, w.L2.id);
      for (let i = 0; i < 30; i += 1)
        await sent(A.B1, i % 2 === 0 ? a.id : b.id, { body: `رسالة ${i}` });
      const limited = await send(A.B1, a.id);
      expect([limited.status, (limited.body as ErrorBody).code]).toEqual([
        429,
        'RATE_LIMITED',
      ]);
      expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);
      expect(
        await prisma.chatMessage.count({ where: { senderId: A.B1.userId } }),
      ).toBe(30);
    });

    it('CHT-16 clock + 60 s after CHT-15, send again; and, inside the window, repeat a stored clientMessageId: 200; the repeat answers 200 with the stored message and is not counted', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      const first = await sent(A.B1, conv.id, { body: 'الأولى' });
      for (let i = 1; i < 30; i += 1)
        await sent(A.B1, conv.id, { body: `رسالة ${i}` });
      await fails(send(A.B1, conv.id), 429, 'RATE_LIMITED');
      expect(
        await sent(A.B1, conv.id, {
          clientMessageId: first.clientMessageId,
          body: 'إعادة',
        }),
      ).toEqual(first);
      await sendWindowPasses(A.B1);
      await sent(A.B1, conv.id, { body: 'بعد الدقيقة' });
      expect(
        await prisma.chatMessage.count({ where: { senderId: A.B1.userId } }),
      ).toBe(31);
    });

    it('CHT-17 detail, messages, send, read on a conversation the user is not in: 404 NOT_FOUND on each', async () => {
      const w = await world(['L1']);
      const { id, first } = await chatOnL1(w);
      for (const call of [
        api('get', `/v1/customer/conversations/${id}`, A.B2),
        api('get', `/v1/customer/conversations/${id}/messages`, A.B2),
        api(
          'get',
          `/v1/customer/conversations/${id}/messages/${first.id}`,
          A.B2,
        ),
        send(A.B2, id),
        read(A.B2, id, first.id),
      ])
        await fails(call, 404, 'NOT_FOUND');
    });

    it('CHT-20 realtime: B1 on instance 1, S1’s socket on instance 2, B1 sends: S1 gets chat.message {conversationId, message} (sentByMe false) in < 1 s via Redis pub/sub; B1’s other device gets it with sentByMe true; no push to S1', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      const sellerSocket = await listen(A.S1, replicaUrl);
      const buyerSocket = await listen(A.B1, url);
      const started = Date.now();
      const message = await sent(A.B1, conv.id, { body: 'هل البرسيم متوفر؟' });
      await until(
        () => named(sellerSocket, 'chat.message').length === 1,
        WITHIN_MS,
      );
      expect(Date.now() - started).toBeLessThan(WITHIN_MS);
      const asSeller = await ok<Message>(
        api(
          'get',
          `/v1/customer/conversations/${conv.id}/messages/${message.id}`,
          A.S1,
        ),
      );
      expect(asSeller.sentByMe).toBe(false);
      expect(named(sellerSocket, 'chat.message')[0].payload).toEqual({
        conversationId: conv.id,
        message: asSeller,
      });
      await until(() => named(buyerSocket, 'chat.message').length === 1);
      expect(named(buyerSocket, 'chat.message')[0].payload).toEqual({
        conversationId: conv.id,
        message,
      });
      await pushDone(message.id);
      expect(pushesOf(message.id)).toHaveLength(0);
    });

    it('CHT-21 offline: S1 has no socket, B1 sends: 200; exactly 1 push chat_message, no inbox row; title B1’s name, body the text, S1’s language; data {route: chat, id}; thread chat:<id>; S1 then gets it by resync', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      const message = await sent(A.B1, conv.id, {
        body: 'رسالة وأنت غير متصل',
      });
      await pushDone(message.id);
      const pushes = pushesOf(message.id);
      expect(pushes).toHaveLength(1);
      expect(pushes[0]).toMatchObject({
        title: NAMES.B1,
        body: 'رسالة وأنت غير متصل',
        threadKey: `chat:${conv.id}`,
        data: { route: 'chat', id: conv.id },
      });
      expect(
        await prisma.notification.count({ where: { userId: A.S1.userId } }),
      ).toBe(0);
      expect(
        (await messages(A.S1, conv.id, { after: message.id })).items,
      ).toEqual([]);
      expect((await messages(A.S1, conv.id)).items.map((m) => m.id)).toEqual([
        message.id,
      ]);
    });

    it('CHT-22 socket auth on /rt: no token; an invalid token; a token that expires while connected; B2 connected with a valid token: handshake refused for no/invalid token; socket closed when the token expires; B2 gets no event of the B1–S1 conversation', async () => {
      const w = await world(['L1']);
      expect((await connect(undefined)).error).toBeDefined();
      expect((await connect('not-one-of-ours')).error).toBeDefined();
      const claims = JSON.parse(
        Buffer.from(A.B2.accessToken.split('.')[1], 'base64url').toString(),
      ) as { sid: string; iat: number; exp: number };
      const user: AuthenticatedUser = {
        userId: A.B2.userId,
        sessionId: claims.sid,
        audience: 'customer',
        organisationId: null,
      };
      const lifetimeMs = (claims.exp - claims.iat) * 1000;
      const short = await app
        .get<AccessTokens>(ACCESS_TOKENS)
        .sign(user, new Date(Date.now() - lifetimeMs + 2_000));
      const expiring = await connect(short);
      expect(expiring.error).toBeUndefined();
      await until(() => !expiring.socket.connected, 6_000);

      const stranger = await listen(A.B2);
      const seller = await listen(A.S1);
      const conv = await opened(A.B1, w.L1.id);
      const message = await sent(A.B1, conv.id);
      await until(() => named(seller, 'chat.message').length === 1);
      await ok(read(A.S1, conv.id, message.id));
      await until(() => named(seller, 'chat.read').length === 1);
      expect(chatEvents(stranger)).toEqual([]);
    });

    it('CHT-23 reconnect resync: S1 disconnects, B1 sends 5, S1 reconnects: unread + first page, then ?after=<newest held> until a short page, then the conversation, then the outbox again: exactly the 5, oldest first, no gap, no duplicate; read ticks from counterpartReadUpToMessageId', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      const socket = await listen(A.S1, replicaUrl);
      const held = await sent(A.B1, conv.id, { body: 'قبل الانقطاع' });
      await until(() => named(socket, 'chat.message').length === 1);
      const outboxMessage = await sent(A.S1, conv.id, {
        body: 'من صندوق الإرسال',
      });
      await ok(read(A.B1, conv.id, outboxMessage.id));
      await disconnect(socket, A.S1);
      const missed: Message[] = [];
      for (let i = 0; i < 5; i += 1)
        missed.push(await sent(A.B1, conv.id, { body: `فاتت ${i}` }));

      const back = await listen(A.S1, replicaUrl);
      expect(await unread(A.S1)).toEqual({ conversations: 1, messages: 6 });
      expect((await listed(A.S1)).map((c) => c.id)).toEqual([conv.id]);
      const resynced: Message[] = [];
      let after = held.id;
      for (;;) {
        const page = await messages(A.S1, conv.id, { after, limit: 2 });
        expect(page.nextCursor).toBeNull();
        resynced.push(...page.items);
        if (page.items.length < 2) break;
        after = page.items[page.items.length - 1].id;
      }
      expect(resynced.map((m) => m.id)).toEqual([
        outboxMessage.id,
        ...missed.map((m) => m.id),
      ]);
      expect(new Set(resynced.map((m) => m.id)).size).toBe(resynced.length);
      expect(
        (await conversation(A.S1, conv.id)).counterpartReadUpToMessageId,
      ).toBe(outboxMessage.id);
      expect(
        await sent(A.S1, conv.id, {
          clientMessageId: outboxMessage.clientMessageId,
          body: 'من صندوق الإرسال',
        }),
      ).toEqual({ ...outboxMessage, readAt: anyString });
      expect(named(back, 'chat.message')).toHaveLength(0);
      const live = await sent(A.B1, conv.id);
      await until(() => named(back, 'chat.message').length === 1);
      expect(
        (named(back, 'chat.message')[0].payload.message as Message).id,
      ).toBe(live.id);
    });

    it('CHT-24 both participants send 20 messages each at once on different instances; page with ?after= from the first id: all 40 stored; each once in (createdAt, id) order', async () => {
      const w = await world(['L1']);
      const conv = await opened(A.B1, w.L1.id);
      const seed = await sent(A.B1, conv.id, { body: 'البداية' });
      const replicaHttp = () => request(replica.getHttpServer());
      const responses = await Promise.all(
        Array.from({ length: 40 }, (_, index) => {
          const user = index % 2 === 0 ? A.B1 : A.S1;
          const base = index % 2 === 0 ? http() : replicaHttp();
          return base
            .post(`/v1/customer/conversations/${conv.id}/messages`)
            .set('Authorization', `Bearer ${user.accessToken}`)
            .send({
              clientMessageId: randomUUID(),
              type: 'text',
              body: `متزامنة ${index}`,
            });
        }),
      );
      expect(responses.map((res) => res.status)).toEqual(Array(40).fill(200));
      const paged: Message[] = [];
      let after = seed.id;
      for (;;) {
        const page = await messages(A.S1, conv.id, { after, limit: 7 });
        paged.push(...page.items);
        if (page.items.length < 7) break;
        after = page.items[page.items.length - 1].id;
      }
      expect(paged).toHaveLength(40);
      expect(new Set(paged.map((m) => m.id))).toEqual(
        new Set(responses.map((res) => (res.body as Message).id)),
      );
      const order = (m: Message) => `${m.createdAt}|${m.id}`;
      expect(paged.map(order)).toEqual([...paged.map(order)].sort());
      const asBuyer: Message[] = [];
      after = seed.id;
      for (;;) {
        const page = await messages(A.B1, conv.id, { after, limit: 50 });
        asBuyer.push(...page.items);
        if (page.items.length < 50) break;
        after = page.items[page.items.length - 1].id;
      }
      expect(asBuyer.map((m) => m.id)).toEqual(paged.map((m) => m.id));
    });
  });

  describe('Reports and transcript (RPT)', () => {
    it('RPT-01 report listing L4 POST /v1/customer/reports {targetType: listing, targetId: L4, reason: fraud, note}: 201 {id, number, targetType, targetId, reason, status, createdAt}; open; number from 2001; reportedUser X', async () => {
      const w = await world(['L1', 'L4']);
      const filed = await ok<Report>(
        report(A.B1, 'listing', w.L4.id, 'fraud', 'السعر غير حقيقي'),
        201,
      );
      expect(filed).toEqual({
        id: anyString,
        number: expect.any(Number) as unknown,
        targetType: 'listing',
        targetId: w.L4.id,
        reason: 'fraud',
        status: 'open',
        createdAt: iso(D0),
      });
      expect(filed.number).toBeGreaterThanOrEqual(2001);
      const row = await prisma.feedReport.findUniqueOrThrow({
        where: { id: filed.id },
      });
      expect(row).toMatchObject({
        reportedUserId: A.X.userId,
        note: 'السعر غير حقيقي',
        status: 'open',
      });
    });

    it('RPT-02 report a buy request and conversation CHT-01; then targetType user: 201 each open; conversation reportedUser S1, buy request reportedUser its owner; user → 400 VALIDATION_FAILED', async () => {
      const w = await world(['L1']);
      const { id } = await chatOnL1(w);
      const r = await posted(A.B2);
      const onRequest = await reported(
        A.B1,
        'buy_request',
        r.id,
        'offensive_content',
      );
      const onChat = await reported(A.B1, 'conversation', id, 'harassment');
      for (const filed of [onRequest, onChat])
        expect(filed.status).toBe('open');
      expect(
        (
          await prisma.feedReport.findUniqueOrThrow({
            where: { id: onRequest.id },
          })
        ).reportedUserId,
      ).toBe(A.B2.userId);
      expect(
        (
          await prisma.feedReport.findUniqueOrThrow({
            where: { id: onChat.id },
          })
        ).reportedUserId,
      ).toBe(A.S1.userId);
      await invalid(report(A.B1, 'user', A.S1.userId), 'targetType');
    });

    it('RPT-03 report the same target twice while open / in_review; two parallel POSTs; again after the first is closed: 200 with the same report; parallel one 201 + one 200, one row; after close 201 a new report', async () => {
      const w = await world(['L1', 'L2', 'L4']);
      const first = await reported(A.B1, 'listing', w.L4.id);
      expect(await ok<Report>(report(A.B1, 'listing', w.L4.id))).toEqual(first);
      await ok(act(first.id, { action: 'warn' }));
      expect(await ok<Report>(report(A.B1, 'listing', w.L4.id))).toEqual({
        ...first,
        status: 'in_review',
      });
      const both = await Promise.all([
        report(A.B2, 'listing', w.L2.id),
        report(A.B2, 'listing', w.L2.id),
      ]);
      expect(both.map((res) => res.status).sort()).toEqual([200, 201]);
      expect(
        await prisma.feedReport.count({
          where: { reporterId: A.B2.userId, targetId: w.L2.id },
        }),
      ).toBe(1);
      const dismissedOne = (both[0].body as Report).id;
      await ok(act(dismissedOne, { action: 'dismiss' }));
      const again = await ok<Report>(report(A.B2, 'listing', w.L2.id), 201);
      expect(again.id).not.toBe(dismissedOne);
    });

    it('RPT-04 report a conversation the user is not in; an unknown or hidden listing; a bad reason; a 501-char note: 404 NOT_FOUND; 404 NOT_FOUND; 400; 400 (note 0–500, empty → null)', async () => {
      const w = await world();
      const { id } = await chatOnL1(w);
      await fails(report(A.B2, 'conversation', id), 404, 'NOT_FOUND');
      await fails(report(A.B2, 'listing', randomUUID()), 404, 'NOT_FOUND');
      await fails(report(A.B2, 'listing', w.L5.id), 404, 'NOT_FOUND');
      await invalid(report(A.B2, 'listing', w.L1.id, 'spam'), 'reason');
      await invalid(
        report(A.B2, 'listing', w.L1.id, 'fraud', 'م'.repeat(501)),
        'note',
      );
      const blank = await ok<Report>(
        report(A.B2, 'listing', w.L1.id, 'other', '   '),
        201,
      );
      expect(
        (await prisma.feedReport.findUniqueOrThrow({ where: { id: blank.id } }))
          .note,
      ).toBeNull();
    });

    it('RPT-05 queue GET /v1/admin/feed/reports?status=open&targetType=conversation; listings ?reported=true; reports/counts; detail: conversation report listed with reporter, reportedUser, context {type, id, title}; L4 with openReports ≥ 1; counts per targetType {open, in_review, closed}; detail note, previousReports, context.status, actions, allowedActions [remove_content, warn, ban, dismiss]', async () => {
      const w = await world(['L1', 'L4']);
      const { id } = await chatOnL1(w);
      const onChat = await reported(A.B1, 'conversation', id);
      const onL4 = await ok<Report>(
        report(A.B1, 'listing', w.L4.id, 'fraud', 'سعر مضلل'),
        201,
      );
      const queue = await ok<Page<Record<string, unknown>>>(
        api('get', '/v1/admin/feed/reports', M, undefined, {
          status: 'open',
          targetType: 'conversation',
        }),
      );
      expect(queue.items.find((item) => item.id === onChat.id)).toMatchObject({
        status: 'open',
        targetType: 'conversation',
        reporter: { id: A.B1.userId, name: NAMES.B1 },
        reportedUser: { id: A.S1.userId, feedBanned: false },
        context: { type: 'feed_listing', id: w.L1.id, title: SPEC.L1.title },
      });
      const listings = await ok<Page<{ id: string; openReports: number }>>(
        api('get', '/v1/admin/feed/listings', M, undefined, { reported: true }),
      );
      expect(
        listings.items.find((item) => item.id === w.L4.id)?.openReports,
      ).toBeGreaterThanOrEqual(1);
      const counts = await ok<Record<string, Record<string, number>>>(
        api('get', '/v1/admin/feed/reports/counts', M),
      );
      expect(counts.conversation).toMatchObject({
        open: expect.any(Number) as unknown,
        in_review: expect.any(Number) as unknown,
        closed: expect.any(Number) as unknown,
      });
      expect(counts.conversation.open).toBeGreaterThanOrEqual(1);
      expect(counts.listing.open).toBeGreaterThanOrEqual(1);
      expect(counts.buy_request).toBeDefined();
      expect(await reportDetail(onL4.id)).toMatchObject({
        note: 'سعر مضلل',
        previousReports: 0,
        context: {
          type: 'feed_listing',
          id: w.L4.id,
          title: SPEC.L4.title,
          status: 'active',
        },
        actions: [],
        allowedActions: ['remove_content', 'warn', 'ban', 'dismiss'],
      });
    });

    it('RPT-06 transcript of the conversation report GET …/reports/:id/transcript, twice: 200 each, oldest first, {conversationId, participants, items, nextCursor}; chat message shape, images signed; 2 audit rows feed.conversation.transcript_viewed (entity conversation, label #number, metadata {reportId, reportNumber, cursor})', async () => {
      const w = await world(['L1']);
      const { id, first } = await chatOnL1(w);
      const photo = await sent(A.S1, id, {
        type: 'image',
        mediaId: await image(A.S1, 'chat.image'),
        body: 'الصورة',
      });
      // The transcript runs up to the report: the report comes after both messages.
      clock.set(plus(MIN));
      const onChat = await reported(A.B1, 'conversation', id);
      const one = await ok<Record<string, unknown>>(transcript(onChat.id));
      const two = await ok<Record<string, unknown>>(transcript(onChat.id));
      expect(two).toEqual(
        expect.objectContaining({ conversationId: id, nextCursor: null }),
      );
      expect(one).toMatchObject({
        conversationId: id,
        participants: [
          { id: A.B1.userId, name: NAMES.B1 },
          { id: A.S1.userId, name: NAMES.S1 },
        ],
        items: [
          {
            id: first.id,
            senderId: A.B1.userId,
            type: 'text',
            body: first.body,
            image: null,
            readAt: null,
            createdAt: first.createdAt,
          },
          {
            id: photo.id,
            senderId: A.S1.userId,
            type: 'image',
            body: 'الصورة',
            image: {
              url: anyString,
              expiresAt: anyString,
              contentType: 'image/png',
            },
          },
        ],
        nextCursor: null,
      });
      const rows = await audits('feed.conversation.transcript_viewed', id);
      expect(rows).toHaveLength(2);
      for (const row of rows)
        expect(row).toMatchObject({
          actorId: M.userId,
          entity: 'conversation',
          entityLabel: `#${onChat.number}`,
          metadata: {
            reportId: onChat.id,
            reportNumber: onChat.number,
            cursor: null,
          },
        });
    });

    it('RPT-07 transcript for a listing report; for an unknown report id: 404 NOT_FOUND each; no audit row', async () => {
      const w = await world(['L1', 'L4']);
      await chatOnL1(w);
      const onListing = await reported(A.B1, 'listing', w.L4.id);
      await fails(transcript(onListing.id), 404, 'NOT_FOUND');
      await fails(transcript(randomUUID()), 404, 'NOT_FOUND');
      expect(await audits('feed.conversation.transcript_viewed')).toHaveLength(
        0,
      );
    });

    it('RPT-08 transcript, queue, counts, detail or actions without the permission (N): 403 PERMISSION_DENIED, details.permission feed', async () => {
      const w = await world(['L1']);
      const { id } = await chatOnL1(w);
      const onChat = await reported(A.B1, 'conversation', id);
      for (const call of [
        api('get', `/v1/admin/feed/reports/${onChat.id}/transcript`, N),
        api('get', '/v1/admin/feed/reports', N),
        api('get', '/v1/admin/feed/reports/counts', N),
        api('get', `/v1/admin/feed/reports/${onChat.id}`, N),
        api('post', `/v1/admin/feed/reports/${onChat.id}/actions`, N, {
          action: 'dismiss',
        }),
      ])
        await fails(call, 403, 'PERMISSION_DENIED', { permission: 'feed' });
      expect((await reportDetail(onChat.id)).status).toBe('open');
    });

    it('RPT-09 action remove_content {reasonCode: fraud} on RPT-01: 200 detail in_review; L4 removed (removedReasonCode), out of browse; X gets feed_listing_removed; reporter not told; audit feed.listing.removed with reportId; no remove_content in allowedActions; other open reports about L4 against X actioned (closed_by_cascade, no notice); a chat report about L4 against someone else stays open', async () => {
      const w = await world(['L1', 'L4']);
      const xChat = await opened(A.B1, w.L4.id);
      await sent(A.B1, xChat.id);
      await sent(A.X, xChat.id, { body: 'حوّل العربون أولًا' });
      const rpt01 = await reported(A.B1, 'listing', w.L4.id);
      const sibling = await reported(A.B2, 'listing', w.L4.id);
      const chatAgainstX = await reported(
        A.B1,
        'conversation',
        xChat.id,
        'harassment',
      );
      const chatAgainstB1 = await reported(
        A.X,
        'conversation',
        xChat.id,
        'harassment',
      );
      const detail = await ok<ReportDetail>(
        act(rpt01.id, { action: 'remove_content', reasonCode: 'fraud' }),
      );
      expect(detail.status).toBe('in_review');
      expect(detail.allowedActions).not.toContain('remove_content');
      expect(detail.context.status).toBe('removed');
      expect(await reportDetail(rpt01.id)).toEqual(detail);
      expect(
        await prisma.feedListing.findUniqueOrThrow({ where: { id: w.L4.id } }),
      ).toMatchObject({
        status: 'removed',
        removedReasonCode: 'fraud',
      });
      expect(await browseIds()).toEqual([w.L1.id]);
      expect(await inbox(A.X, 'feed_listing_removed')).toEqual([
        expect.objectContaining({
          bodyAr: `تم حذف إعلانك «${SPEC.L4.title}»، افتحه لمعرفة السبب`,
          bodyEn: `Your post "${SPEC.L4.title}" was removed. Open it to see why`,
        }),
      ]);
      expect(
        await prisma.outboxEvent.count({
          where: { payload: { path: ['userId'], equals: A.B1.userId } },
        }),
      ).toBe(0);
      const rows = await audits('feed.listing.removed', w.L4.id);
      expect(rows).toHaveLength(1);
      expect(rows[0].metadata).toMatchObject({ reportId: rpt01.id });
      for (const cascaded of [sibling, chatAgainstX]) {
        const after = await reportDetail(cascaded.id);
        expect(after.status).toBe('actioned');
        expect(after.actions.map((a) => a.action)).toEqual([
          'closed_by_cascade',
        ]);
      }
      expect((await reportDetail(chatAgainstB1.id)).status).toBe('open');
      expect(await outbox(A.B2, 'feed_listing_removed')).toHaveLength(0);
    });

    it('RPT-10 action warn; warn again on the same report: 200 in_review; the reported user gets feed_warning; audit feed.report.warned; second warn → 409 REPORT_ACTION_NOT_ALLOWED, one notice only', async () => {
      const w = await world(['L1', 'L4']);
      const filed = await reported(A.B1, 'listing', w.L4.id);
      const detail = await ok<ReportDetail>(act(filed.id, { action: 'warn' }));
      expect(detail.status).toBe('in_review');
      expect(detail.allowedActions).not.toContain('warn');
      await fails(
        act(filed.id, { action: 'warn' }),
        409,
        'REPORT_ACTION_NOT_ALLOWED',
        { status: 'in_review', action: 'warn' },
      );
      const notices = await inbox(A.X, 'feed_warning');
      expect(notices).toEqual([
        expect.objectContaining({
          titleAr: 'تنبيه',
          titleEn: 'Warning',
          bodyAr:
            'وصلنا بلاغ عن نشاطك في سوق الأعلاف، نرجو الالتزام بشروط الاستخدام',
          bodyEn:
            'We received a report about your activity in the feed marketplace. Please follow the terms of use',
          data: { route: 'feed', id: A.X.userId },
        }),
      ]);
      expect(await audits('feed.report.warned', filed.id)).toHaveLength(1);
    });

    it('RPT-11 action dismiss on an open report; then the transcript of that dismissed conversation report: 200 dismissed, closedAt set; target unchanged; audit feed.report.dismissed; transcript still 200 with a new audit row', async () => {
      const w = await world(['L1']);
      const { id } = await chatOnL1(w);
      const onChat = await reported(A.B1, 'conversation', id);
      const detail = await ok<ReportDetail>(
        act(onChat.id, { action: 'dismiss' }),
      );
      expect(detail).toMatchObject({
        status: 'dismissed',
        closedAt: iso(D0),
        allowedActions: [],
      });
      expect((await myListing(A.S1, w.L1.id)).status).toBe('active');
      expect(await audits('feed.report.dismissed', onChat.id)).toHaveLength(1);
      await ok(transcript(onChat.id));
      expect(
        await audits('feed.conversation.transcript_viewed', id),
      ).toHaveLength(1);
    });

    it('RPT-12 any action on an actioned / dismissed report; dismiss on an in_review report: 409 REPORT_ACTION_NOT_ALLOWED {status, action}; status unchanged', async () => {
      const w = await world(['L1', 'L2', 'L4']);
      const toDismiss = await reported(A.B1, 'listing', w.L2.id);
      await ok(act(toDismiss.id, { action: 'dismiss' }));
      const toBan = await reported(A.B1, 'listing', w.L4.id);
      await ok(act(toBan.id, { action: 'ban', note: 'احتيال' }));
      const inReview = await reported(A.B2, 'listing', w.L1.id);
      await ok(act(inReview.id, { action: 'warn' }));
      for (const [report1, status] of [
        [toDismiss, 'dismissed'],
        [toBan, 'actioned'],
      ] as const)
        for (const body of [
          { action: 'warn' },
          { action: 'dismiss' },
          { action: 'close' },
          { action: 'ban', note: 'مرة أخرى' },
          { action: 'remove_content', reasonCode: 'fraud' },
        ]) {
          await fails(act(report1.id, body), 409, 'REPORT_ACTION_NOT_ALLOWED', {
            status,
            action: body.action,
          });
          expect((await reportDetail(report1.id)).status).toBe(status);
        }
      await fails(
        act(inReview.id, { action: 'dismiss' }),
        409,
        'REPORT_ACTION_NOT_ALLOWED',
        { status: 'in_review', action: 'dismiss' },
      );
      expect((await reportDetail(inReview.id)).status).toBe('in_review');
    });
  });

  describe('Block (BLK)', () => {
    /** B1 and S1 with conversations on L1 and L2 (one message each), both on sockets. */
    async function blockWorld() {
      const w = await world(['L1', 'L2']);
      const onL1 = await chatOnL1(w);
      const onL2 = await opened(A.B1, w.L2.id);
      const second = await sent(A.B1, onL2.id);
      await pushDone(onL1.first.id);
      await pushDone(second.id);
      push.calls.splice(0);
      const buyerSocket = await listen(A.B1);
      const sellerSocket = await listen(A.S1, replicaUrl);
      return { w, onL1, onL2: onL2.id, buyerSocket, sellerSocket };
    }

    it('BLK-01 block POST /v1/customer/users/S1/block: 200 {userId, name, blocked: true, blockedAt}; one UserBlock; both get chat.conversation once per conversation of the pair; B1 blockedByMe/blocked_by_me; S1 blockedMe/blocked_me', async () => {
      const { onL1, onL2, buyerSocket, sellerSocket } = await blockWorld();
      const blocked = await ok<Record<string, unknown>>(
        block(A.B1, A.S1.userId),
      );
      expect(blocked).toEqual({
        userId: A.S1.userId,
        name: NAMES.S1,
        blocked: true,
        blockedAt: anyString,
      });
      expect(
        await prisma.userBlock.count({ where: { blockerId: A.B1.userId } }),
      ).toBe(1);
      await until(
        () =>
          named(buyerSocket, 'chat.conversation').length === 2 &&
          named(sellerSocket, 'chat.conversation').length === 2,
      );
      for (const socket of [buyerSocket, sellerSocket])
        expect(
          named(socket, 'chat.conversation')
            .map((e) => e.payload.conversationId)
            .sort(),
        ).toEqual([onL1.id, onL2].sort());
      expect(await conversation(A.B1, onL1.id)).toMatchObject({
        blockedByMe: true,
        blockedMe: false,
        canSend: false,
        readOnlyReason: 'blocked_by_me',
      });
      expect(await conversation(A.S1, onL1.id)).toMatchObject({
        blockedByMe: false,
        blockedMe: true,
        canSend: false,
        readOnlyReason: 'blocked_me',
      });
    });

    it('BLK-02 block again: 200 with the first blockedAt; still one row', async () => {
      await blockWorld();
      const first = await ok<{ blockedAt: string }>(block(A.B1, A.S1.userId));
      clock.set(plus(MIN));
      expect(await ok(block(A.B1, A.S1.userId))).toEqual(first);
      expect(
        await prisma.userBlock.count({ where: { blockerId: A.B1.userId } }),
      ).toBe(1);
      expect(await ok(api('get', '/v1/customer/blocks', A.B1))).toEqual({
        items: [first],
        nextCursor: null,
      });
    });

    it('BLK-03 blocker sends to the blocked user: 403 USER_BLOCKED blockedBy me; no message, no event, no push', async () => {
      const { onL1, sellerSocket } = await blockWorld();
      await ok(block(A.B1, A.S1.userId));
      const count = await prisma.chatMessage.count();
      await fails(send(A.B1, onL1.id), 403, 'USER_BLOCKED', {
        blockedBy: 'me',
      });
      expect(await prisma.chatMessage.count()).toBe(count);
      expect(named(sellerSocket, 'chat.message')).toHaveLength(0);
      expect(push.calls).toHaveLength(0);
    });

    it('BLK-04 blocked user sends to the blocker: 403 USER_BLOCKED blockedBy them; nothing stored, no push', async () => {
      const { onL1, buyerSocket } = await blockWorld();
      await ok(block(A.B1, A.S1.userId));
      const count = await prisma.chatMessage.count();
      await fails(send(A.S1, onL1.id), 403, 'USER_BLOCKED', {
        blockedBy: 'them',
      });
      expect(await prisma.chatMessage.count()).toBe(count);
      expect(named(buyerSocket, 'chat.message')).toHaveLength(0);
      expect(push.calls).toHaveLength(0);
    });

    it('BLK-05 either side opens a new conversation (another context); B1 re-opens the L1 conversation: new 403 USER_BLOCKED with the right blockedBy; existing 200 with canSend false', async () => {
      const { w, onL1 } = await blockWorld();
      const L3 = await postedAs(A.S1, 'L3');
      const r = await posted(A.B1);
      await ok(block(A.B1, A.S1.userId));
      await fails(open(A.B1, L3.id), 403, 'USER_BLOCKED', { blockedBy: 'me' });
      await fails(open(A.S1, r.id, 'feed_buy_request'), 403, 'USER_BLOCKED', {
        blockedBy: 'them',
      });
      expect(await ok<Conversation>(open(A.B1, w.L1.id))).toMatchObject({
        id: onL1.id,
        canSend: false,
      });
    });

    it('BLK-06 read the old history while blocked; POST …/read: 200; readable; canSend false; B1 blocked_by_me, S1 blocked_me; read allowed; still in both lists', async () => {
      const { onL1 } = await blockWorld();
      await ok(block(A.B1, A.S1.userId));
      for (const [user, reason] of [
        [A.B1, 'blocked_by_me'],
        [A.S1, 'blocked_me'],
      ] as const) {
        expect((await messages(user, onL1.id)).items.map((m) => m.id)).toEqual([
          onL1.first.id,
        ]);
        expect(await conversation(user, onL1.id)).toMatchObject({
          canSend: false,
          readOnlyReason: reason,
        });
        expect((await listed(user)).map((c) => c.id)).toContain(onL1.id);
      }
      expect(
        (await ok<Conversation>(read(A.S1, onL1.id, onL1.first.id)))
          .unreadCount,
      ).toBe(0);
    });

    it('BLK-07 S1 responds to R3 while blocked: 403 USER_BLOCKED; signed-in request detail canRespond false and blockedMe true', async () => {
      await blockWorld();
      const r3 = await posted(A.B1);
      await ok(block(A.B1, A.S1.userId));
      await fails(respond(A.S1, r3.id), 403, 'USER_BLOCKED', {
        blockedBy: 'them',
      });
      expect(
        await ok<BuyRequestDetail>(
          api('get', `/v1/customer/feed/buy-requests/${r3.id}`, A.S1),
        ),
      ).toMatchObject({
        canRespond: false,
        blockedMe: true,
        blockedByMe: false,
      });
      expect(
        await prisma.conversation.count({ where: { contextId: r3.id } }),
      ).toBe(0);
    });

    it('BLK-08 unblock POST …/users/S1/unblock, then send both ways; unblock again: 200 {blocked: false, blockedAt: null}; row gone; chat.conversation to both; sends 200 both ways; second unblock 200 no change', async () => {
      const { onL1, buyerSocket, sellerSocket } = await blockWorld();
      await ok(block(A.B1, A.S1.userId));
      await until(() => named(sellerSocket, 'chat.conversation').length === 2);
      const unblocked = await ok(block(A.B1, A.S1.userId, 'unblock'));
      expect(unblocked).toEqual({
        userId: A.S1.userId,
        name: NAMES.S1,
        blocked: false,
        blockedAt: null,
      });
      expect(
        await prisma.userBlock.count({ where: { blockerId: A.B1.userId } }),
      ).toBe(0);
      await until(
        () =>
          named(buyerSocket, 'chat.conversation').length === 4 &&
          named(sellerSocket, 'chat.conversation').length === 4,
      );
      await sent(A.B1, onL1.id);
      await sent(A.S1, onL1.id);
      expect(await ok(block(A.B1, A.S1.userId, 'unblock'))).toEqual(unblocked);
    });

    it('BLK-09 block self; block an unknown user: 409 CONVERSATION_SELF; 404 NOT_FOUND', async () => {
      await fails(block(A.B1, A.B1.userId), 409, 'CONVERSATION_SELF');
      await fails(block(A.B1, randomUUID()), 404, 'NOT_FOUND');
      expect(
        await prisma.userBlock.count({ where: { blockerId: A.B1.userId } }),
      ).toBe(0);
    });

    it('BLK-10 blocked user’s listings in the blocker’s browse and detail: shown in browse; signed-in detail blockedByMe true, canChat false', async () => {
      const w = await world(['L1', 'L2']);
      await ok(block(A.B1, A.S1.userId));
      expect(await browseIds()).toEqual(ids(w.L2, w.L1));
      expect(
        await ok<ListingDetail>(viewerListing(A.B1, w.L1.id)),
      ).toMatchObject({
        blockedByMe: true,
        blockedMe: false,
        canChat: false,
      });
    });
  });

  describe('Ban (BAN)', () => {
    /** L1 (S1), L4 (X); B1 chats with X on L4; X has a buy request; one open report on X. */
    async function banWorld() {
      const w = await world(['L1', 'L4']);
      const xChat = await opened(A.B1, w.L4.id);
      await sent(A.B1, xChat.id);
      const xRequest = await posted(A.X);
      const open1 = await reported(A.B2, 'listing', w.L4.id);
      return { w, xChat: xChat.id, xRequest, open1 };
    }

    it('BAN-01 ban X POST /v1/admin/feed/users/:id/ban {reason}: 200 ban state (reportId null); L4 stays active but leaves browse, search, near-me; L4 public 404 seller_banned; X’s requests leave the board; X gets feed_banned; other open reports on X actioned (closed_by_cascade); audit feed.user.banned; X /feed/me feedBanned true, banned', async () => {
      const { w, xRequest, open1 } = await banWorld();
      const state = await ok<BanState>(ban(A.X, 'احتيال متكرر'));
      expect(state).toEqual({
        id: A.X.userId,
        name: NAMES.X,
        phone: A.X.phone,
        isFeedSeller: true,
        feedBanned: true,
        feedBannedAt: iso(D0),
        feedBanReason: 'احتيال متكرر',
        bannedBy: { id: M.userId, name: expect.anything() as unknown },
        reportId: null,
      });
      expect(
        await ok(api('get', `/v1/admin/feed/users/${A.X.userId}/ban`, M)),
      ).toEqual(state);
      expect(
        (await prisma.feedListing.findUniqueOrThrow({ where: { id: w.L4.id } }))
          .status,
      ).toBe('active');
      expect(await browseIds()).toEqual([w.L1.id]);
      expect(await browseIds({ q: 'برسيم' })).toEqual([w.L1.id]);
      expect(await browseIds({ near: NEAR, sort: 'nearest' })).toEqual([
        w.L1.id,
      ]);
      await listingGone(w.L4.id, 'seller_banned');
      expect(ids(...(await board()).items)).not.toContain(xRequest.id);
      const notices = await inbox(A.X, 'feed_banned');
      expect(notices).toEqual([
        expect.objectContaining({
          titleAr: 'تم إيقافك',
          titleEn: 'Suspended',
          bodyAr: 'تم إيقافك من سوق الأعلاف: احتيال متكرر',
          bodyEn:
            "You've been suspended from the feed marketplace: احتيال متكرر",
          data: { route: 'feed', id: A.X.userId },
        }),
      ]);
      const cascaded = await reportDetail(open1.id);
      expect(cascaded.status).toBe('actioned');
      expect(cascaded.actions.map((a) => a.action)).toEqual([
        'closed_by_cascade',
      ]);
      expect(await audits('feed.user.banned', A.X.userId)).toHaveLength(1);
      expect(await me(A.X)).toMatchObject({
        feedBanned: true,
        sellerStatus: 'banned',
      });
    });

    it('BAN-02 X posts a listing: 403 FEED_BANNED (before FEED_SELLER_REQUIRED); no listing', async () => {
      await banWorld();
      await ok(ban(A.X));
      const count = await prisma.feedListing.count({
        where: { sellerId: A.X.userId },
      });
      await fails(
        postListing(A.X, await listingBody('L4')),
        403,
        'FEED_BANNED',
      );
      expect(
        await prisma.feedListing.count({ where: { sellerId: A.X.userId } }),
      ).toBe(count);
    });

    it('BAN-03 X responds to a buy request: 403 FEED_BANNED; no conversation', async () => {
      await banWorld();
      const r = await posted(A.B1);
      await ok(ban(A.X));
      await fails(respond(A.X, r.id), 403, 'FEED_BANNED');
      expect(
        await prisma.conversation.count({ where: { contextId: r.id } }),
      ).toBe(0);
    });

    it('BAN-04 X sends a message in an existing conversation; opens a new one: 403 FEED_BANNED on both; nothing stored; X still lists and reads the conversation (200)', async () => {
      const { w, xChat } = await banWorld();
      await ok(ban(A.X));
      const count = await prisma.chatMessage.count({
        where: { conversationId: xChat },
      });
      await fails(send(A.X, xChat), 403, 'FEED_BANNED');
      await fails(open(A.X, w.L1.id), 403, 'FEED_BANNED');
      expect(
        await prisma.chatMessage.count({ where: { conversationId: xChat } }),
      ).toBe(count);
      expect(
        await prisma.conversation.count({ where: { buyerId: A.X.userId } }),
      ).toBe(0);
      expect((await listed(A.X)).map((c) => c.id)).toEqual([xChat]);
      expect((await messages(A.X, xChat)).items).toHaveLength(count);
      await conversation(A.X, xChat);
    });

    it('BAN-05 X renews, edits and resumes a listing; then pauses one and deletes one: renew / edit / resume 403 FEED_BANNED, no change; pause 200 paused, delete 200 deleted', async () => {
      const { w } = await banWorld();
      const second = await postedAs(A.X, 'L4', { title: 'برسيم ثاني' });
      await ok(ban(A.X));
      const before = await myListing(A.X, w.L4.id);
      await fails(listingAction(A.X, w.L4.id, 'renew'), 403, 'FEED_BANNED');
      await fails(listingAction(A.X, w.L4.id, 'edit'), 403, 'FEED_BANNED');
      expect(await myListing(A.X, w.L4.id)).toEqual(before);
      expect(
        (await ok<MyListing>(listingAction(A.X, w.L4.id, 'pause'))).status,
      ).toBe('paused');
      await fails(listingAction(A.X, w.L4.id, 'resume'), 403, 'FEED_BANNED');
      expect((await myListing(A.X, w.L4.id)).status).toBe('paused');
      expect(
        (await ok<MyListing>(listingAction(A.X, second.id, 'delete'))).status,
      ).toBe('deleted');
    });

    it('BAN-06 X browses listings and the board; reads own listings, own buy requests and /feed/me; posts and edits a buy request; closes one: every GET 200; post / edit 403 FEED_BANNED, no request; close 200 closed', async () => {
      const { w, xRequest } = await banWorld();
      await ok(ban(A.X));
      for (const path of [
        '/v1/public/feed/listings',
        '/v1/public/feed/buy-requests',
        '/v1/customer/feed/my/listings',
        `/v1/customer/feed/my/listings/${w.L4.id}`,
        '/v1/customer/feed/my/buy-requests',
        `/v1/customer/feed/my/buy-requests/${xRequest.id}`,
        '/v1/customer/feed/me',
      ])
        await ok(api('get', path, A.X));
      const count = await prisma.feedBuyRequest.count({
        where: { requesterId: A.X.userId },
      });
      await fails(postRequest(A.X, requestBody()), 403, 'FEED_BANNED');
      await fails(
        api('patch', `/v1/customer/feed/my/buy-requests/${xRequest.id}`, A.X, {
          quantity: 9,
        }),
        403,
        'FEED_BANNED',
      );
      expect(
        await prisma.feedBuyRequest.count({
          where: { requesterId: A.X.userId },
        }),
      ).toBe(count);
      expect(
        (
          await ok<BuyRequest>(
            api(
              'post',
              `/v1/customer/feed/my/buy-requests/${xRequest.id}/close`,
              A.X,
            ),
          )
        ).status,
      ).toBe('closed');
    });

    it('BAN-07 banned users GET /v1/admin/feed/banned-users?q; GET …/users/:id/ban: 200; X listed newest ban first, items = the ban state; q matches name or mobile; the user state endpoint returns the same body', async () => {
      await banWorld();
      await ok(ban(A.X));
      clock.set(plus(MIN));
      await ok(ban(A.B2, 'إزعاج'));
      const all = await ok<Page<BanState>>(
        api('get', '/v1/admin/feed/banned-users', M, undefined, { limit: 50 }),
      );
      const ours = all.items.filter((item) =>
        [A.X.userId, A.B2.userId].includes(item.id),
      );
      expect(ours.map((item) => item.id)).toEqual([A.B2.userId, A.X.userId]);
      const state = await ok<BanState>(
        api('get', `/v1/admin/feed/users/${A.X.userId}/ban`, M),
      );
      expect(ours[1]).toEqual(state);
      for (const q of [NAMES.X, A.X.phone.slice(-9)]) {
        const found = await ok<Page<BanState>>(
          api('get', '/v1/admin/feed/banned-users', M, undefined, { q }),
        );
        expect(found.items).toEqual([state]);
      }
    });

    it('BAN-08 unban POST …/users/:id/unban {}: 200 feedBanned false, the rest null; X can post and send again; L4 back in browse; a post removed one by one stays removed; closed reports stay closed; X gets feed_unbanned; audit feed.user.unbanned', async () => {
      const { w, xChat, open1 } = await banWorld();
      const removedOne = await postedAs(A.X, 'L4', { title: 'برسيم محذوف' });
      await ok(
        api('post', `/v1/admin/feed/listings/${removedOne.id}/remove`, M, {
          reasonCode: 'duplicate',
        }),
      );
      await ok(ban(A.X));
      const state = await ok<BanState>(unban(A.X));
      expect(state).toMatchObject({
        feedBanned: false,
        feedBannedAt: null,
        feedBanReason: null,
        bannedBy: null,
        reportId: null,
      });
      expect(await browseIds()).toEqual(ids(w.L4, w.L1));
      expect((await myListing(A.X, removedOne.id)).status).toBe('removed');
      expect((await reportDetail(open1.id)).status).toBe('actioned');
      await ok(
        postListing(
          A.X,
          await listingBody('L4', { title: 'برسيم بعد الإيقاف' }),
        ),
        201,
      );
      await sent(A.X, xChat);
      expect(await inbox(A.X, 'feed_unbanned')).toEqual([
        expect.objectContaining({
          titleAr: 'تم رفع الإيقاف',
          bodyAr: 'تم رفع الإيقاف، تقدر تستخدم سوق الأعلاف من جديد',
          bodyEn:
            'Your suspension was lifted. You can use the feed marketplace again',
          data: { route: 'feed', id: A.X.userId },
        }),
      ]);
      expect(await audits('feed.user.unbanned', A.X.userId)).toHaveLength(1);
    });
  });

  describe('Flags off (FLG)', () => {
    /** L1 (S1), B1's request R1, the B1–S1 chat on L1 with one message. */
    async function flagWorld() {
      const w = await world(['L1']);
      const chat = await chatOnL1(w);
      const r1 = await posted(A.B1);
      return { w, chat, r1 };
    }
    const feedRoutes = (w: World, r1: BuyRequest): request.Test[] => [
      api('get', '/v1/public/feed/types'),
      api('get', '/v1/public/feed/cities'),
      api('get', '/v1/public/feed/listings', null, undefined, { near: 'bad' }),
      api('get', `/v1/public/feed/listings/${w.L1.id}`),
      api('get', '/v1/public/feed/buy-requests'),
      api('get', `/v1/public/feed/buy-requests/${r1.id}`),
      api('get', '/v1/customer/feed/me', A.B1),
      api('post', '/v1/customer/feed/seller-applications', A.B1, {
        businessName: '',
      }),
      api('get', `/v1/customer/feed/listings/${w.L1.id}`, A.B1),
      api('get', `/v1/customer/feed/buy-requests/${r1.id}`, A.S1),
      api('post', '/v1/customer/feed/my/listings', A.S1, { title: '' }),
      api('get', '/v1/customer/feed/my/listings', A.S1),
      api('get', `/v1/customer/feed/my/listings/${w.L1.id}`, A.S1),
      api('patch', `/v1/customer/feed/my/listings/${w.L1.id}`, A.S1, {
        quantity: -1,
      }),
      api('delete', `/v1/customer/feed/my/listings/${w.L1.id}`, A.S1),
      api('post', `/v1/customer/feed/my/listings/${w.L1.id}/pause`, A.S1),
      api('post', `/v1/customer/feed/my/listings/${w.L1.id}/resume`, A.S1),
      api('post', `/v1/customer/feed/my/listings/${w.L1.id}/renew`, A.S1),
      api('post', '/v1/customer/feed/my/buy-requests', A.B1, { quantity: 0 }),
      api('get', '/v1/customer/feed/my/buy-requests', A.B1),
      api('get', `/v1/customer/feed/my/buy-requests/${r1.id}`, A.B1),
      api('patch', `/v1/customer/feed/my/buy-requests/${r1.id}`, A.B1, {
        quantity: 0,
      }),
      api('post', `/v1/customer/feed/my/buy-requests/${r1.id}/close`, A.B1),
    ];
    const chatRoutes = (
      w: World,
      chat: { id: string; first: Message },
    ): request.Test[] => [
      open(A.B1, w.L1.id),
      api('get', '/v1/customer/conversations', A.B1),
      api('get', `/v1/customer/conversations/${chat.id}`, A.B1),
      api('get', `/v1/customer/conversations/${chat.id}/messages`, A.B1),
      api(
        'get',
        `/v1/customer/conversations/${chat.id}/messages`,
        A.B1,
        undefined,
        { after: chat.first.id },
      ),
      api(
        'get',
        `/v1/customer/conversations/${chat.id}/messages/${chat.first.id}`,
        A.B1,
      ),
      send(A.B1, chat.id),
      read(A.S1, chat.id, chat.first.id),
      api('get', '/v1/customer/chat/unread', A.S1),
      block(A.B1, A.S1.userId),
      block(A.B1, A.S1.userId, 'unblock'),
      api('get', '/v1/customer/blocks', A.B1),
      api('post', '/v1/customer/media/uploads', A.B1, {
        purpose: 'chat.image',
        contentType: 'image/png',
      }),
    ];

    it('FLG-01 feed off: every /v1/public/feed/* and /v1/customer/feed/* route; listing/buy-request reports: 404 FEATURE_DISABLED feature feed, before body validation; no state change', async () => {
      const { w, r1 } = await flagWorld();
      await setFlags({ feed: false });
      for (const call of [
        ...feedRoutes(w, r1),
        respond(A.S1, r1.id),
        report(A.B2, 'listing', w.L1.id),
        report(A.B2, 'buy_request', r1.id),
      ])
        await disabled(call, 'feed');
      await setFlags({ feed: true });
      expect((await myListing(A.S1, w.L1.id)).status).toBe('active');
      expect(
        await prisma.feedReport.count({ where: { reporterId: A.B2.userId } }),
      ).toBe(0);
    });

    it('FLG-02 feed off: admin applications, listings, buy requests, reports, transcript, bans → 404 FEATURE_DISABLED feed; admin /v1/admin/feed/types* and /v1/admin/feed/settings stay open (200)', async () => {
      const { w, r1 } = await flagWorld();
      const id = randomUUID();
      await setFlags({ feed: false });
      for (const call of [
        api('get', '/v1/admin/feed/seller-applications', M),
        api('post', `/v1/admin/feed/seller-applications/${id}/approve`, M),
        api('get', '/v1/admin/feed/listings', M),
        api('get', '/v1/admin/feed/listings/counts', M),
        api('post', `/v1/admin/feed/listings/${w.L1.id}/remove`, M, {
          reasonCode: 'fraud',
        }),
        api('get', '/v1/admin/feed/buy-requests', M),
        api('post', `/v1/admin/feed/buy-requests/${r1.id}/remove`, M, {
          reasonCode: 'fraud',
        }),
        api('get', '/v1/admin/feed/reports', M),
        api('get', '/v1/admin/feed/reports/counts', M),
        api('get', `/v1/admin/feed/reports/${id}/transcript`, M),
        api('get', '/v1/admin/feed/banned-users', M),
        api('post', `/v1/admin/feed/users/${A.X.userId}/ban`, M, {
          reason: 'x',
        }),
      ])
        await disabled(call, 'feed');
      await ok(
        api('get', '/v1/admin/feed/types', M, undefined, {
          includeHidden: true,
        }),
      );
      await ok(
        api('patch', `/v1/admin/feed/types/${types.straw}`, M, {
          sortOrder: 4,
        }),
      );
      const settings = await ok<Record<string, number>>(
        api('get', '/v1/admin/feed/settings', M),
      );
      await ok(api('put', '/v1/admin/feed/settings', M, settings));
    });

    it('FLG-03 feed off, chat on: open a new conversation → 404 FEATURE_DISABLED feed; respond → 404 feed; read, send, read receipt and list in an existing feed conversation → 200', async () => {
      const { w, chat, r1 } = await flagWorld();
      await setFlags({ feed: false });
      await disabled(open(A.B2, w.L1.id), 'feed');
      await disabled(respond(A.S1, r1.id), 'feed');
      await conversation(A.B1, chat.id);
      await messages(A.S1, chat.id);
      const reply = await sent(A.S1, chat.id);
      await ok(read(A.B1, chat.id, reply.id));
      expect((await listed(A.B1)).map((c) => c.id)).toEqual([chat.id]);
    });

    it('FLG-04 chat off: open, list, detail, messages (both modes), one message, send, read, unread, block, unblock, blocks list, chat.image upload: 404 FEATURE_DISABLED feature chat on each; no state change', async () => {
      const { w, chat } = await flagWorld();
      await setFlags({ chat: false });
      for (const call of chatRoutes(w, chat)) await disabled(call, 'chat');
      await setFlags({ chat: true });
      expect(
        await prisma.chatMessage.count({ where: { conversationId: chat.id } }),
      ).toBe(1);
      expect(
        await prisma.userBlock.count({ where: { blockerId: A.B1.userId } }),
      ).toBe(0);
      expect(await unread(A.S1)).toEqual({ conversations: 1, messages: 1 });
    });

    it('FLG-05 chat off: socket on /rt while the other side sends and reads: no chat.message, chat.read or chat.conversation event; no chat_message push (a job queued before the flag went off is skipped)', async () => {
      const { chat } = await flagWorld();
      const socket = await listen(A.S1);
      await setFlags({ chat: false });
      await disabled(send(A.B1, chat.id), 'chat');
      await disabled(read(A.B1, chat.id, chat.first.id), 'chat');
      await disabled(block(A.B1, A.S1.userId), 'chat');
      await setFlags({ chat: true });
      await disconnect(socket, A.S1);
      await worker.pause(true);
      const queued = await sent(A.B1, chat.id);
      await setFlags({ chat: false });
      await worker.resume();
      await pushDone(queued.id);
      expect(pushesOf(queued.id)).toHaveLength(0);
      expect(chatEvents(socket)).toEqual([]);
    });

    it('FLG-06 chat off, feed on: respond; "Chat with seller": respond 404 FEATURE_DISABLED chat; open 404 chat; no conversation, no responsesCount change, no push', async () => {
      const { w, r1 } = await flagWorld();
      await setFlags({ chat: false });
      await disabled(respond(A.S1, r1.id), 'chat');
      await disabled(open(A.B2, w.L1.id), 'chat');
      await setFlags({ chat: true });
      expect(
        await prisma.conversation.count({ where: { contextId: r1.id } }),
      ).toBe(0);
      expect(
        await prisma.conversation.count({ where: { buyerId: A.B2.userId } }),
      ).toBe(0);
      expect((await ok<BuyRequest>(publicRequest(r1.id))).responsesCount).toBe(
        0,
      );
      expect(await outbox(A.B1, 'feed_buy_request_responded')).toHaveLength(0);
    });

    it('FLG-07 chat off: block/unblock; report a conversation; admin transcript: 404 FEATURE_DISABLED chat each; the reports queue still lists older conversation reports and can close them', async () => {
      const { chat } = await flagWorld();
      const older = await reported(A.B1, 'conversation', chat.id);
      await setFlags({ chat: false });
      await disabled(block(A.B1, A.S1.userId), 'chat');
      await disabled(block(A.B1, A.S1.userId, 'unblock'), 'chat');
      await disabled(report(A.S1, 'conversation', chat.id), 'chat');
      await disabled(transcript(older.id), 'chat');
      const queue = await ok<Page<{ id: string }>>(
        api('get', '/v1/admin/feed/reports', M, undefined, {
          targetType: 'conversation',
          status: 'open',
        }),
      );
      expect(queue.items.map((item) => item.id)).toContain(older.id);
      expect(
        (await ok<ReportDetail>(act(older.id, { action: 'dismiss' }))).status,
      ).toBe('dismissed');
    });

    it('FLG-08 both off: every route of FLG-01 and FLG-04: 404 FEATURE_DISABLED on each; open names chat (checked first); respond names feed (route flag first)', async () => {
      const { w, chat, r1 } = await flagWorld();
      await setFlags({ feed: false, chat: false });
      for (const call of feedRoutes(w, r1)) await disabled(call, 'feed');
      const [openCall, ...rest] = chatRoutes(w, chat);
      await disabled(openCall, 'chat');
      for (const call of rest) await disabled(call, 'chat');
      await disabled(respond(A.S1, r1.id), 'feed');
    });

    it('FLG-09 GET /v1/public/settings/client per combination: 200; features.feed / features.chat match the flags; no other new key', async () => {
      const shapes: string[][] = [];
      for (const [feed, chat] of [
        [true, true],
        [true, false],
        [false, true],
        [false, false],
      ]) {
        await setFlags({ feed, chat });
        const body = await ok<{ features: Record<string, boolean> }>(
          api('get', '/v1/public/settings/client'),
        );
        expect(body.features).toMatchObject({ feed, chat });
        shapes.push([...keysOf(body)].sort());
      }
      for (const shape of shapes) expect(shape).toEqual(shapes[0]);
    });

    it('FLG-10 jobs with feed off: feed-expiry and feed-expiring-soon: expiry still writes expired; no feed_listing_expired / feed_listing_expiring push while off', async () => {
      const w = await world(['L1', 'L2']);
      await setFlags({ feed: false });
      clock.set(new Date('2027-04-08T06:00:00.000Z'));
      await expiringJob();
      clock.set(new Date('2027-04-09T06:00:30.000Z'));
      await expireJob();
      expect(
        (await prisma.feedListing.findUniqueOrThrow({ where: { id: w.L1.id } }))
          .status,
      ).toBe('expired');
      expect(
        (await prisma.feedListing.findUniqueOrThrow({ where: { id: w.L2.id } }))
          .status,
      ).toBe('active');
      expect(await outbox(A.S1, 'feed_listing_expired')).toHaveLength(0);
      expect(await outbox(A.S1, 'feed_listing_expiring')).toHaveLength(0);
    });

    it('FLG-11 flags back on: all data back unchanged (listings, conversations, unread counts)', async () => {
      const { chat } = await flagWorld();
      const before = {
        browse: await browse(),
        list: await listed(A.S1),
        unread: await unread(A.S1),
        history: await messages(A.S1, chat.id),
        mine: await ok(api('get', '/v1/customer/feed/my/listings', A.S1)),
      };
      await setFlags({ feed: false, chat: false });
      await setFlags({ feed: true, chat: true });
      expect({
        browse: await browse(),
        list: await listed(A.S1),
        unread: await unread(A.S1),
        history: await messages(A.S1, chat.id),
        mine: await ok(api('get', '/v1/customer/feed/my/listings', A.S1)),
      }).toEqual(before);
    });
  });

  describe('Roles and ownership (ROL)', () => {
    it('ROL-01 get / edit / pause / resume / renew / delete S1’s listing on /v1/customer/feed/my/listings/:id* as X (approved seller): 404 NOT_FOUND; unchanged', async () => {
      const w = await world(['L1', 'L4']);
      for (const action of [
        'get',
        'edit',
        'pause',
        'resume',
        'renew',
        'delete',
      ])
        await fails(listingAction(A.X, w.L1.id, action), 404, 'NOT_FOUND');
      expect(await myListing(A.S1, w.L1.id)).toEqual(w.L1);
    });

    it('ROL-02 get / edit / close B1’s buy request R1 on /v1/customer/feed/my/buy-requests/:id* as S1: 404 NOT_FOUND; unchanged', async () => {
      await approve(A.S1, 'S1');
      const r1 = await posted(A.B1);
      const path = `/v1/customer/feed/my/buy-requests/${r1.id}`;
      for (const call of [
        api('get', path, A.S1),
        api('patch', path, A.S1, { quantity: 9 }),
        api('post', `${path}/close`, A.S1),
      ])
        await fails(call, 404, 'NOT_FOUND');
      expect(await ok(api('get', path, A.B1))).toEqual(r1);
    });

    it('ROL-03 another user’s conversation (see CHT-17): 404 NOT_FOUND', async () => {
      const w = await world(['L1']);
      const { id } = await chatOnL1(w);
      await fails(
        api('get', `/v1/customer/conversations/${id}`, A.B2),
        404,
        'NOT_FOUND',
      );
    });

    it('ROL-04 customer feed routes as a vendor (V): 403 FORBIDDEN', async () => {
      const w = await world(['L1']);
      for (const call of [
        api('get', '/v1/customer/feed/me', V),
        api('post', '/v1/customer/feed/seller-applications', V, {}),
        api('get', '/v1/customer/feed/my/listings', V),
        api('post', '/v1/customer/feed/my/buy-requests', V, {}),
        api('get', `/v1/customer/feed/listings/${w.L1.id}`, V),
        open(V, w.L1.id),
        api('get', '/v1/customer/conversations', V),
        report(V, 'listing', w.L1.id),
        block(V, A.S1.userId),
      ])
        await fails(call, 403, 'FORBIDDEN');
    });

    it('ROL-05 admin feed routes as a customer (B1): 403 FORBIDDEN', async () => {
      for (const call of [
        api('get', '/v1/admin/feed/seller-applications', A.B1),
        api('get', '/v1/admin/feed/listings', A.B1),
        api('get', '/v1/admin/feed/buy-requests', A.B1),
        api('get', '/v1/admin/feed/reports', A.B1),
        api('get', '/v1/admin/feed/banned-users', A.B1),
        api('post', `/v1/admin/feed/users/${A.X.userId}/ban`, A.B1, {
          reason: 'x',
        }),
        api('get', '/v1/admin/feed/types', A.B1),
        api('get', '/v1/admin/feed/settings', A.B1),
      ])
        await fails(call, 403, 'FORBIDDEN');
    });

    it('ROL-06 admin feed routes as staff without the area feed (N): 403 PERMISSION_DENIED, details.permission feed', async () => {
      for (const call of [
        api('get', '/v1/admin/feed/seller-applications', N),
        api('get', '/v1/admin/feed/listings', N),
        api('get', '/v1/admin/feed/listings/counts', N),
        api('get', '/v1/admin/feed/buy-requests', N),
        api('get', '/v1/admin/feed/reports', N),
        api('get', '/v1/admin/feed/banned-users', N),
        api('get', `/v1/admin/feed/users/${A.X.userId}/ban`, N),
        api('post', `/v1/admin/feed/users/${A.X.userId}/ban`, N, {
          reason: 'x',
        }),
        api('get', '/v1/admin/feed/types', N),
      ])
        await fails(call, 403, 'PERMISSION_DENIED', { permission: 'feed' });
    });

    it('ROL-07 deactivated D: post, renew, respond, open, send, report, block → 403 ACCOUNT_DISABLED; while deactivated L6 and D’s requests leave browse and the board, public details 404 FEED_LISTING_NOT_FOUND / FEED_BUY_REQUEST_NOT_FOUND; status unchanged; after reactivation back and 200', async () => {
      const w = await world(['L1', 'L6']);
      const dChat = await opened(A.B1, w.L6.id);
      await sent(A.B1, dChat.id);
      const dRequest = await posted(A.D);
      const r1 = await posted(A.B1);
      await prisma.user.update({
        where: { id: A.D.userId },
        data: { disabledAt: D0 },
      });
      for (const call of [
        postListing(A.D, { title: 'x' }),
        listingAction(A.D, w.L6.id, 'renew'),
        respond(A.D, r1.id),
        open(A.D, w.L1.id),
        send(A.D, dChat.id),
        report(A.D, 'listing', w.L1.id),
        block(A.D, A.B1.userId),
      ])
        await fails(call, 403, 'ACCOUNT_DISABLED');
      expect(await browseIds()).toEqual([w.L1.id]);
      expect(ids(...(await board()).items)).toEqual([r1.id]);
      await listingGone(w.L6.id, null);
      await fails(
        publicRequest(dRequest.id),
        404,
        'FEED_BUY_REQUEST_NOT_FOUND',
        { reason: null },
      );
      expect(
        (await prisma.feedListing.findUniqueOrThrow({ where: { id: w.L6.id } }))
          .status,
      ).toBe('active');
      expect(
        (
          await prisma.feedBuyRequest.findUniqueOrThrow({
            where: { id: dRequest.id },
          })
        ).status,
      ).toBe('open');
      await prisma.user.update({
        where: { id: A.D.userId },
        data: { disabledAt: null },
      });
      expect(await browseIds()).toEqual(ids(w.L6, w.L1));
      expect(ids(...(await board()).items).sort()).toEqual(
        [dRequest.id, r1.id].sort(),
      );
      await ok(publicListing(w.L6.id));
      await ok(publicRequest(dRequest.id));
    });

    it('ROL-08 non-approved user posts a listing (SEL-06, SEL-10 for the e2e): 403 FEED_SELLER_REQUIRED; no listing', async () => {
      await fails(
        postListing(
          A.B1,
          await listingBody('L1', { imageMediaIds: [await image(A.B1)] }),
        ),
        403,
        'FEED_SELLER_REQUIRED',
      );
      expect(
        await prisma.feedListing.count({ where: { sellerId: A.B1.userId } }),
      ).toBe(0);
    });
  });

  describe('No payments (NOP)', () => {
    it('NOP-01 count orders, payments, ledger rows, wallet movements, commission/finance rows before and after the whole suite: unchanged counts', async () => {
      const w = await world();
      const chat = await chatOnL1(w);
      const r1 = await posted(A.B1);
      await ok(respond(A.S1, r1.id));
      await reported(A.B1, 'conversation', chat.id);
      await ok(ban(A.X));
      expect(await moneyCounts()).toEqual(moneyBefore);
    });

    it('NOP-02 listing, detail, owner, buy-request and conversation context responses: priceHalalasPerUnit as entered (2,500 for L1); buy requests carry only budgetHalalasPerUnit; pricePerKgHalalas the only derived price; no VAT, fee, total or commission field', async () => {
      const w = await world(['L1']);
      const r1 = await posted(A.B1, { budgetHalalasPerUnit: 185_000 });
      const chat = await chatOnL1(w);
      const bodies: unknown[] = [
        await ok<Listing>(publicListing(w.L1.id)),
        await ok<ListingDetail>(viewerListing(A.B1, w.L1.id)),
        await myListing(A.S1, w.L1.id),
        await browse(),
        await ok(api('get', `/v1/admin/feed/listings/${w.L1.id}`, M)),
        await ok(publicRequest(r1.id)),
        await ok(
          api('get', `/v1/customer/feed/my/buy-requests/${r1.id}`, A.B1),
        ),
        await conversation(A.B1, chat.id),
      ];
      for (const listing of bodies.slice(0, 3))
        expect(listing).toMatchObject({
          priceHalalasPerUnit: 2_500,
          pricePerKgHalalas: 125,
        });
      expect(
        (await conversation(A.B1, chat.id)).context.priceHalalasPerUnit,
      ).toBe(2_500);
      for (const body of bodies)
        for (const key of keysOf(body))
          expect([key, key !== 'totalCount' && money(key)]).toEqual([
            key,
            false,
          ]);
      const requestKeys = [...keysOf(bodies[5])].filter((key) =>
        /halalas/i.test(key),
      );
      expect(requestKeys).toEqual(['budgetHalalasPerUnit']);
    });

    it.todo(
      'NOP-03 no "buy", cart or checkout entry on feed screens (mobile) — needs the mobile app on a device; a staging UI check (MOB rows)',
    );
  });

  describe('1.0 compatibility (CMP)', () => {
    /** What the 1.0 app reads (profile, settings, inbox, addresses), as `user`. */
    async function oneZero(user: TestUser) {
      return {
        settings: await ok<{ features: Record<string, boolean> }>(
          api('get', '/v1/public/settings/client'),
        ),
        me: await ok(api('get', '/v1/customer/me', user)),
        notifications: await ok(api('get', '/v1/customer/notifications', user)),
        unreadCount: await ok(
          api('get', '/v1/customer/notifications/unread-count', user),
        ),
        addresses: await ok(api('get', '/v1/customer/addresses', user)),
        coverage: await ok(api('get', '/v1/public/coverage/cities')),
      };
    }
    const withoutFeatures = (shape: Awaited<ReturnType<typeof oneZero>>) => {
      const features = { ...shape.settings.features };
      delete features.feed;
      delete features.chat;
      return { ...shape, settings: { ...shape.settings, features } };
    };

    it('CMP-01 every endpoint 1.0 calls, flags off: identical apart from features.feed and features.chat (false) in GET /v1/public/settings/client; isFeedSeller / feedBanned in no 1.0 response', async () => {
      await approve(A.S1, 'S1');
      const on = await oneZero(A.S1);
      await setFlags({ feed: false, chat: false });
      const off = await oneZero(A.S1);
      expect(off.settings.features).toMatchObject({ feed: false, chat: false });
      expect(withoutFeatures(off)).toEqual(withoutFeatures(on));
      for (const key of keysOf(off))
        expect(['isFeedSeller', 'feedBanned', 'is_feed_seller']).not.toContain(
          key,
        );
    });

    it('CMP-02 same with flags on: no new field 1.0 parses; nothing new to see; chat.* events reach customer rooms only', async () => {
      const w = await world(['L1']);
      await ok(ban(A.X));
      const shape = await oneZero(A.X);
      expect(shape.settings.features).toMatchObject({ feed: true, chat: true });
      for (const key of keysOf(shape))
        expect(['isFeedSeller', 'feedBanned', 'is_feed_seller']).not.toContain(
          key,
        );
      const vendorSocket = await connect(V.accessToken);
      expect(vendorSocket.error).toBeUndefined();
      const seller = await listen(A.S1);
      const chat = await chatOnL1(w);
      await until(() => named(seller, 'chat.message').length === 1);
      await ok(read(A.S1, chat.id, chat.first.id));
      await until(() => named(seller, 'chat.read').length === 1);
      expect(
        vendorSocket.events.filter((event) => event.name.startsWith('chat.')),
      ).toEqual([]);
    });

    it('CMP-03 the same account gets a chat message, a feed_buy_request_responded and a feed_banned: chat push only (route chat), no inbox row; feed kinds are inbox rows with a new route (feed_buy_request, feed) that the inbox list returns with a string type', async () => {
      const w = await world(['L1']);
      const r1 = await posted(A.B1);
      await approve(A.B2, 'B2');
      await ok(respond(A.B2, r1.id));
      const chat = await opened(A.B1, w.L1.id);
      const message = await sent(A.S1, chat.id);
      await pushDone(message.id);
      expect(pushesOf(message.id)).toEqual([
        expect.objectContaining({ data: { route: 'chat', id: chat.id } }),
      ]);
      await ok(ban(A.B1));
      expect(await inbox(A.B1, 'feed_buy_request_responded')).toEqual([
        expect.objectContaining({
          data: {
            route: 'feed_buy_request',
            id: r1.id,
            conversationId: anyString,
          },
        }),
      ]);
      expect(await inbox(A.B1, 'feed_banned')).toEqual([
        expect.objectContaining({ data: { route: 'feed', id: A.B1.userId } }),
      ]);
      const page = await ok<Page<Notice>>(
        api('get', '/v1/customer/notifications', A.B1),
      );
      expect(page.items.map((n) => typeof n.type)).toEqual(
        page.items.map(() => 'string'),
      );
      expect(page.items.map((n) => n.type).sort()).toEqual([
        'feed_banned',
        'feed_buy_request_responded',
      ]);
      expect(
        await ok(api('get', '/v1/customer/notifications/unread-count', A.B1)),
      ).toMatchObject({ count: 2 });
    });
  });
});
