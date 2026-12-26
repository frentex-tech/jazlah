import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import type { Job, Queue } from 'bullmq';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import type { App } from 'supertest/types';
import {
  CONVERSATION_CONTEXT_RESOLVER,
  type ConversationContextPreview,
  type ConversationContextRef,
  type ConversationContextResolver,
} from '@common/conversation-context/conversation-context.port';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { PrismaService } from '@infra/database/prisma.service';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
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
import { ChatPushProcessor } from '@modules/chat/chat-push.processor';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Context = { ownerId: string; preview: ConversationContextPreview };

/**
 * Feed's resolver stand-in (the feed module is another PR): contexts this suite controls.
 * An unknown context throws NOT_FOUND, because feed's own codes
 * (FEED_LISTING_NOT_FOUND, …) do not exist yet; swap them in once #149 merges.
 */
const contexts = new Map<string, Context>();
const keyOf = (ref: ConversationContextRef) =>
  `${ref.contextType}:${ref.contextId}`;
const resolver: ConversationContextResolver = {
  open(ref) {
    const context = contexts.get(keyOf(ref));
    if (context === undefined) {
      return Promise.reject(new AppError(ErrorCode.NOT_FOUND));
    }
    return Promise.resolve({
      counterpartUserId: context.ownerId,
      preview: context.preview,
    });
  },
  previews(refs) {
    const found = new Map<string, ConversationContextPreview>();
    for (const ref of refs) {
      const context = contexts.get(keyOf(ref));
      if (context !== undefined) found.set(keyOf(ref), context.preview);
    }
    return Promise.resolve(found);
  },
};

const ACTIVE: ConversationContextPreview = {
  title: 'برسيم حجازي درجة أولى',
  typeName: { ar: 'برسيم', en: 'Alfalfa' },
  quantity: 40,
  imageUrl: null,
  status: 'active',
  available: true,
  priceHalalasPerUnit: 3500,
  unit: 'bale',
  unitWeightKg: 20,
};

/** chat.md §15 CHT-1: a message reaches the other replica's socket within a second. */
const WITHIN_MS = 1_000;

type MessageBody = {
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
type ConversationBody = {
  id: string;
  context: {
    type: string;
    id: string;
    status: string;
    available: boolean;
    title: string | null;
  };
  myRole: 'buyer' | 'seller';
  counterpart: { userId: string; name: string | null };
  lastMessage: { id: string; sentByMe: boolean } | null;
  unreadCount: number;
  counterpartReadUpToMessageId: string | null;
  blockedByMe: boolean;
  blockedMe: boolean;
  canSend: boolean;
  readOnlyReason: string | null;
  lastMessageAt: string;
  createdAt: string;
};
type Page<T> = { items: T[]; nextCursor: string | null };
type Event = { name: string; payload: Record<string, unknown> };
type Listener = { socket: Socket; events: Event[] };

/**
 * Chat end to end (CHT-API-1, chat.md §15 CHT-1…CHT-12): two API instances sharing the
 * database and Redis (replicas), customers on sockets of either, the push worker on the
 * first with the fake push provider. The `chat` and `feed` flags are on the shared
 * settings row, so this suite runs in the serial phase (scripts/e2e.mjs).
 */
describe('Chat (e2e)', () => {
  let app: INestApplication<App>;
  let replica: INestApplication<App>;
  let url: string;
  let replicaUrl: string;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let presence: RealtimePresence;
  let worker: ChatPushProcessor['worker'];
  let savedFeatures: unknown = {};
  const push = new FakePushProvider();
  const storage = new FakeStorageProvider();
  const sockets: Socket[] = [];
  const userIds: string[] = [];
  const pushQueue = () => app.get<Queue>(getQueueToken(QUEUE_NAMES.chatPush));
  /** Push jobs the worker finished (completed or failed), by message id. */
  const pushJobsDone = new Set<string>();

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const overrides = [
      { provide: SMS_PORTS, useValue: [sms] },
      { provide: STORAGE_PORT, useValue: storage },
      { provide: NOTIFICATION_PROVIDER, useValue: push },
      // Feed's own resolver is in the app (#937); the suite's contexts replace it.
      { provide: CONVERSATION_CONTEXT_RESOLVER, useValue: resolver },
    ];
    app = await createHttpApp({
      overrides,
      workers: [ChatPushProcessor],
    });
    replica = await createHttpApp({
      overrides,
    });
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
    await setFlags({ chat: true, feed: true });
    await app.listen(0);
    url = `http://127.0.0.1:${(app.getHttpServer() as { address(): AddressInfo }).address().port}/rt`;
    await replica.listen(0);
    replicaUrl = `http://127.0.0.1:${(replica.getHttpServer() as { address(): AddressInfo }).address().port}/rt`;
  });

  afterEach(async () => {
    for (const socket of sockets.splice(0)) socket.disconnect();
    if (app !== undefined && (await pushQueue().isPaused())) {
      await pushQueue().resume();
    }
    await setFlags({ chat: true, feed: true });
  });

  afterAll(async () => {
    if (app === undefined) return;
    await worker.close();
    await pushQueue().obliterate({ force: true });
    const mine = {
      OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }],
    };
    await prisma.chatMessage.deleteMany({ where: { conversation: mine } });
    await prisma.conversation.deleteMany({ where: mine });
    await prisma.userBlock.deleteMany({
      where: { blockerId: { in: userIds } },
    });
    await prisma.media.deleteMany({ where: { ownerId: { in: userIds } } });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await journey.cleanUp();
    await replica.close();
    await app.close();
    contexts.clear();
  });

  const setFlags = (flags: { chat?: boolean; feed?: boolean }) =>
    prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = "features" || ${JSON.stringify(flags)}::jsonb
      WHERE "singleton"`;
  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;

  async function customer(label: string): Promise<TestUser> {
    const user = await journey.customer(label);
    userIds.push(user.userId);
    return user;
  }

  /** A context of `ownerId` (a listing's seller, or a buy request's buyer). */
  function context(
    ownerId: string,
    type: 'feed_listing' | 'feed_buy_request' = 'feed_listing',
    preview: Partial<ConversationContextPreview> = {},
  ): string {
    const id = randomUUID();
    contexts.set(`${type}:${id}`, {
      ownerId,
      preview: { ...ACTIVE, ...preview },
    });
    return id;
  }

  const open = (
    user: TestUser,
    contextId: string,
    contextType = 'feed_listing',
  ) =>
    http()
      .post('/v1/customer/conversations')
      .set('Authorization', as(user))
      .send({ contextType, contextId });

  const conversation = async (user: TestUser, id: string) =>
    (
      await http()
        .get(`/v1/customer/conversations/${id}`)
        .set('Authorization', as(user))
        .expect(200)
    ).body as ConversationBody;

  const send = (
    user: TestUser,
    conversationId: string,
    body: Record<string, unknown> = {},
  ) =>
    http()
      .post(`/v1/customer/conversations/${conversationId}/messages`)
      .set('Authorization', as(user))
      .send({
        clientMessageId: randomUUID(),
        type: 'text',
        body: 'السلام عليكم',
        ...body,
      });

  const sent = async (
    user: TestUser,
    conversationId: string,
    body: Record<string, unknown> = {},
  ) => (await send(user, conversationId, body).expect(200)).body as MessageBody;

  const messages = async (user: TestUser, id: string, query: string) =>
    (
      await http()
        .get(`/v1/customer/conversations/${id}/messages?${query}`)
        .set('Authorization', as(user))
        .expect(200)
    ).body as Page<MessageBody>;

  const read = (user: TestUser, id: string, upToMessageId: string) =>
    http()
      .post(`/v1/customer/conversations/${id}/read`)
      .set('Authorization', as(user))
      .send({ upToMessageId });

  const unread = async (user: TestUser) =>
    (
      await http()
        .get('/v1/customer/chat/unread')
        .set('Authorization', as(user))
        .expect(200)
    ).body as { conversations: number; messages: number };

  const listed = async (user: TestUser) =>
    (
      (
        await http()
          .get('/v1/customer/conversations?limit=50')
          .set('Authorization', as(user))
          .expect(200)
      ).body as Page<ConversationBody>
    ).items.map((item) => item.id);

  const blockAction = (
    user: TestUser,
    otherId: string,
    action: 'block' | 'unblock',
  ) =>
    http()
      .post(`/v1/customer/users/${otherId}/${action}`)
      .set('Authorization', as(user));

  /** A buyer and a seller with a conversation on the seller's active listing. */
  async function pair(label: string) {
    const buyer = await customer(`${label}-buyer`);
    const seller = await customer(`${label}-seller`);
    const listingId = context(seller.userId);
    const opened = (await open(buyer, listingId).expect(200))
      .body as ConversationBody;
    return { buyer, seller, listingId, id: opened.id, opened };
  }

  /** Resolves once `check` holds, or rejects past `withinMs`. */
  async function until(check: () => boolean, withinMs = 5_000): Promise<void> {
    const started = Date.now();
    while (!check()) {
      if (Date.now() - started > withinMs) {
        throw new Error('A condition this suite waited for never held');
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  async function presenceIs(userId: string, connected: boolean): Promise<void> {
    const started = Date.now();
    while ((await presence.isConnected(`user:${userId}`)) !== connected) {
      if (Date.now() - started > 5_000) {
        throw new Error(
          `Presence of ${userId} never became ${String(connected)}`,
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  /** A connected socket of `user` recording every event, once its room counts in presence. */
  async function listen(user: TestUser, target = url): Promise<Listener> {
    const socket = io(target, {
      auth: { token: user.accessToken },
      transports: ['websocket'],
      reconnection: false,
      timeout: 5_000,
    });
    sockets.push(socket);
    const events: Event[] = [];
    socket.onAny((name: string, payload: Record<string, unknown>) =>
      events.push({ name, payload }),
    );
    await new Promise<void>((resolve, reject) => {
      socket.once('connect', () => resolve());
      socket.once('connect_error', reject);
    });
    await presenceIs(user.userId, true);
    return { socket, events };
  }

  async function disconnect(listener: Listener, user: TestUser): Promise<void> {
    listener.socket.disconnect();
    await presenceIs(user.userId, false);
  }

  const named = (listener: Listener, name: string) =>
    listener.events.filter((event) => event.name === name);

  const pushesOf = (messageId: string) =>
    push.calls.filter((call) => call.notificationId === messageId);

  async function device(user: TestUser): Promise<string> {
    const token = `test-registration-${randomUUID()}`;
    await http()
      .post('/v1/customer/devices')
      .set('Authorization', as(user))
      .send({ fcmToken: token, platform: 'ios', appVersion: 'test' })
      .expect(201);
    return token;
  }

  it('CHT-1: a message sent on one instance reaches the other participant on the other instance within a second', async () => {
    const { buyer, seller, id } = await pair('cht1');
    const sellerSocket = await listen(seller, replicaUrl);
    const buyerSocket = await listen(buyer, url);

    const started = Date.now();
    const message = await sent(buyer, id, { body: 'هل البرسيم متوفر؟' });
    await until(
      () => named(sellerSocket, 'chat.message').length === 1,
      WITHIN_MS,
    );
    expect(Date.now() - started).toBeLessThan(WITHIN_MS);

    const asSeller = (
      await http()
        .get(`/v1/customer/conversations/${id}/messages/${message.id}`)
        .set('Authorization', as(seller))
        .expect(200)
    ).body as MessageBody;
    expect(named(sellerSocket, 'chat.message')[0].payload).toEqual({
      conversationId: id,
      message: asSeller,
    });
    expect(asSeller).toMatchObject({
      sentByMe: false,
      body: 'هل البرسيم متوفر؟',
    });
    // The sender's other devices hear it too, with sentByMe true.
    await until(() => named(buyerSocket, 'chat.message').length === 1);
    expect(named(buyerSocket, 'chat.message')[0].payload).toEqual({
      conversationId: id,
      message,
    });
  });

  it('CHT-2: one push with route chat to a recipient with no socket, none to a connected one', async () => {
    const { buyer, seller, id } = await pair('cht2');
    const token = await device(seller);

    const offline = await sent(buyer, id, { body: 'رسالة وأنت غير متصل' });
    await until(() => pushJobsDone.has(offline.id), 10_000);
    const pushes = pushesOf(offline.id);
    expect(pushes).toHaveLength(1);
    expect(pushes[0]).toMatchObject({
      destinations: [token],
      title: 'مستخدم جزلة',
      body: 'رسالة وأنت غير متصل',
      threadKey: `chat:${id}`,
      data: { route: 'chat', id },
    });

    const online = await listen(seller, replicaUrl);
    const connected = await sent(buyer, id, { body: 'وأنت متصل' });
    await until(() => pushJobsDone.has(connected.id), 10_000);
    expect(pushesOf(connected.id)).toHaveLength(0);
    expect(named(online, 'chat.message')).toHaveLength(1);

    // The app went to the background: the socket closed, the push comes back.
    await disconnect(online, seller);
    const later = await sent(buyer, id, { body: 'بعد الإغلاق' });
    await until(() => pushJobsDone.has(later.id), 10_000);
    expect(pushesOf(later.id)).toHaveLength(1);
  });

  it('CHT-3: a block stops sending and opening both ways, with chat.conversation events, until unblocked', async () => {
    const { buyer, seller, id } = await pair('cht3');
    await sent(buyer, id);
    await device(seller);
    const buyerSocket = await listen(buyer);
    const sellerSocket = await listen(seller, replicaUrl);

    const blocked = (
      await blockAction(buyer, seller.userId, 'block').expect(200)
    ).body as { blockedAt: string };
    expect(blocked).toMatchObject({
      userId: seller.userId,
      blocked: true,
      name: null,
    });
    await until(
      () =>
        named(buyerSocket, 'chat.conversation').length === 1 &&
        named(sellerSocket, 'chat.conversation').length === 1,
    );
    expect(named(sellerSocket, 'chat.conversation')[0].payload).toEqual({
      conversationId: id,
    });
    // Idempotent: the first blockedAt, and no second event.
    const again = (await blockAction(buyer, seller.userId, 'block').expect(200))
      .body as {
      blockedAt: string;
    };
    expect(again.blockedAt).toBe(blocked.blockedAt);

    expect(await conversation(buyer, id)).toMatchObject({
      blockedByMe: true,
      blockedMe: false,
      canSend: false,
      readOnlyReason: 'blocked_by_me',
    });
    expect(await conversation(seller, id)).toMatchObject({
      blockedByMe: false,
      blockedMe: true,
      canSend: false,
      readOnlyReason: 'blocked_me',
    });
    const pushesBefore = push.calls.length;
    const mine = await send(buyer, id).expect(403);
    expect(mine.body).toMatchObject({
      code: 'USER_BLOCKED',
      details: { blockedBy: 'me' },
    });
    const theirs = await send(seller, id).expect(403);
    expect(theirs.body).toMatchObject({
      code: 'USER_BLOCKED',
      details: { blockedBy: 'them' },
    });
    // Opening a new conversation, either way.
    const openMine = await open(buyer, context(seller.userId)).expect(403);
    expect(openMine.body).toMatchObject({
      code: 'USER_BLOCKED',
      details: { blockedBy: 'me' },
    });
    const openTheirs = await open(seller, context(buyer.userId)).expect(403);
    expect(openTheirs.body).toMatchObject({
      code: 'USER_BLOCKED',
      details: { blockedBy: 'them' },
    });
    // The history stays readable and listed on both sides.
    expect((await messages(seller, id, '')).items).toHaveLength(1);
    expect(await listed(buyer)).toContain(id);
    expect(await listed(seller)).toContain(id);

    await blockAction(buyer, seller.userId, 'unblock').expect(200);
    await until(
      () =>
        named(buyerSocket, 'chat.conversation').length === 2 &&
        named(sellerSocket, 'chat.conversation').length === 2,
    );
    expect(await conversation(seller, id)).toMatchObject({
      canSend: true,
      readOnlyReason: null,
    });
    await sent(seller, id);
    await sent(buyer, id);
    expect(push.calls.length - pushesBefore).toBeLessThanOrEqual(1);
  });

  it('CHT-3: unblock removes only my block; self and unknown users are refused; my blocks are listed', async () => {
    const { buyer, seller, id } = await pair('cht3-both');
    await blockAction(buyer, seller.userId, 'block').expect(200);
    await blockAction(seller, buyer.userId, 'block').expect(200);
    const unblocked = (
      await blockAction(buyer, seller.userId, 'unblock').expect(200)
    ).body as unknown;
    expect(unblocked).toEqual({
      userId: seller.userId,
      name: null,
      blocked: false,
      blockedAt: null,
    });
    expect(await conversation(buyer, id)).toMatchObject({
      blockedByMe: false,
      blockedMe: true,
      readOnlyReason: 'blocked_me',
    });
    const blocks = (
      await http()
        .get('/v1/customer/blocks')
        .set('Authorization', as(seller))
        .expect(200)
    ).body as Page<{ userId: string; blocked: boolean }>;
    expect(blocks.items).toEqual([
      expect.objectContaining({ userId: buyer.userId, blocked: true }),
    ]);
    expect(
      (
        await http()
          .get('/v1/customer/blocks')
          .set('Authorization', as(buyer))
          .expect(200)
      ).body,
    ).toEqual({ items: [], nextCursor: null });

    const self = await blockAction(buyer, buyer.userId, 'block').expect(409);
    expect(self.body).toMatchObject({ code: 'CONVERSATION_SELF' });
    const unknown = await blockAction(buyer, randomUUID(), 'block').expect(404);
    expect(unknown.body).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('CHT-3: a staff account answers block and unblock exactly like an unknown id (404), creating no row (#993)', async () => {
    const { buyer } = await pair('cht3-staff');
    const admin = await journey.admin();
    const body = (res: { body: unknown }) => {
      const { code, message, details } = res.body as Record<string, unknown>;
      return { code, message, details };
    };

    for (const action of ['block', 'unblock'] as const) {
      const staff = await blockAction(buyer, admin.userId, action).expect(404);
      const unknown = await blockAction(buyer, randomUUID(), action).expect(
        404,
      );
      expect(body(staff)).toEqual(body(unknown));
    }
    expect(
      await prisma.userBlock.count({
        where: { blockerId: buyer.userId, blockedId: admin.userId },
      }),
    ).toBe(0);
  });

  it('CHT-4: the 31st message within 60 s is RATE_LIMITED with Retry-After; repeats are not counted', async () => {
    const { buyer, id } = await pair('cht4');
    const first = await sent(buyer, id, { body: 'الأولى' });
    for (let repeat = 0; repeat < 5; repeat += 1) {
      await send(buyer, id, { clientMessageId: first.clientMessageId }).expect(
        200,
      );
    }
    for (let count = 2; count <= 30; count += 1) {
      await sent(buyer, id, { body: `رسالة ${count}` });
    }
    const limited = await send(buyer, id).expect(429);
    expect(limited.body).toMatchObject({ code: 'RATE_LIMITED' });
    expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);

    // CHT-5: a retry of a stored clientMessageId past the limit still answers it.
    const retried = await send(buyer, id, {
      clientMessageId: first.clientMessageId,
      body: 'نص آخر',
    }).expect(200);
    expect(retried.body).toEqual(first);
  });

  it('CHT-5: a parallel double open is one conversation, both 200 with the same body', async () => {
    const buyer = await customer('cht5-open-buyer');
    const seller = await customer('cht5-open-seller');
    const listingId = context(seller.userId);
    const [one, two] = await Promise.all([
      open(buyer, listingId),
      open(buyer, listingId),
    ]);
    expect(one.status).toBe(200);
    expect(two.status).toBe(200);
    expect(two.body).toEqual(one.body);
    expect(
      await prisma.conversation.count({ where: { contextId: listingId } }),
    ).toBe(1);
  });

  it('CHT-5: a repeated clientMessageId is one message and one event; the first write wins', async () => {
    const { buyer, seller, id } = await pair('cht5-send');
    const sellerSocket = await listen(seller, replicaUrl);
    const clientMessageId = randomUUID();
    const first = await sent(buyer, id, { clientMessageId, body: 'الأصل' });
    const repeat = await sent(buyer, id, { clientMessageId, body: 'مختلف' });
    expect(repeat).toEqual(first);
    // Events from one process arrive in order: once the next message's event is here, a
    // second event for the repeat would have arrived before it.
    const next = await sent(buyer, id);
    await until(() => named(sellerSocket, 'chat.message').length === 2);
    expect(
      named(sellerSocket, 'chat.message').map(
        (event) => (event.payload.message as MessageBody).id,
      ),
    ).toEqual([first.id, next.id]);
    expect((await messages(buyer, id, '')).items.map((m) => m.id)).toEqual([
      next.id,
      first.id,
    ]);
  });

  it('CHT-5: a retry of a stored clientMessageId after a block or an expiry still answers 200', async () => {
    const { buyer, seller, id, listingId } = await pair('cht5-retry');
    const stored = await sent(buyer, id);

    await blockAction(seller, buyer.userId, 'block').expect(200);
    expect((await send(buyer, id).expect(403)).body).toMatchObject({
      code: 'USER_BLOCKED',
    });
    expect(
      (
        await send(buyer, id, {
          clientMessageId: stored.clientMessageId,
        }).expect(200)
      ).body,
    ).toEqual(stored);
    await blockAction(seller, buyer.userId, 'unblock').expect(200);

    contexts.get(`feed_listing:${listingId}`)!.preview = {
      ...ACTIVE,
      status: 'expired',
      available: false,
    };
    expect((await send(buyer, id).expect(409)).body).toMatchObject({
      code: 'CONVERSATION_READ_ONLY',
    });
    expect(
      (
        await send(buyer, id, {
          clientMessageId: stored.clientMessageId,
        }).expect(200)
      ).body,
    ).toEqual(stored);
  });

  it('CHT-6: with chat off every endpoint and the chat.image upload answer FEATURE_DISABLED; no event, no push', async () => {
    const { buyer, seller, id, listingId } = await pair('cht6-chat');
    await device(seller);
    const sellerSocket = await listen(seller, replicaUrl);
    const message = await sent(buyer, id);
    await until(() => named(sellerSocket, 'chat.message').length === 1);
    await disconnect(sellerSocket, seller);
    const watcher = await listen(buyer);

    // A push job queued before the flag went off is skipped when it runs. The queue
    // pauses in Redis: `worker.pause()` lets a fetch already blocked in Redis take the
    // next job anyway, which ran it before the flag went off (the flake).
    await pushQueue().pause();
    const queued = await sent(buyer, id);
    await setFlags({ chat: false });
    const auth = ['Authorization', as(buyer)] as const;
    const calls = [
      http()
        .post('/v1/customer/conversations')
        .set(...auth)
        .send({ contextType: 'feed_listing', contextId: listingId }),
      http()
        .get('/v1/customer/conversations')
        .set(...auth),
      http()
        .get(`/v1/customer/conversations/${id}`)
        .set(...auth),
      http()
        .get('/v1/customer/chat/unread')
        .set(...auth),
      http()
        .get(`/v1/customer/conversations/${id}/messages`)
        .set(...auth),
      http()
        .get(`/v1/customer/conversations/${id}/messages/${message.id}`)
        .set(...auth),
      send(buyer, id),
      read(buyer, id, message.id),
      blockAction(buyer, seller.userId, 'block'),
      blockAction(buyer, seller.userId, 'unblock'),
      http()
        .get('/v1/customer/blocks')
        .set(...auth),
      http()
        .post('/v1/customer/media/uploads')
        .set(...auth)
        .send({ purpose: 'chat.image', contentType: 'image/png' }),
    ];
    for (const call of calls) {
      const response = await call;
      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({
        code: 'FEATURE_DISABLED',
        details: { feature: 'chat' },
      });
    }
    await pushQueue().resume();
    await until(() => pushJobsDone.has(queued.id), 10_000);
    expect(pushesOf(queued.id)).toHaveLength(0);
    expect(named(watcher, 'chat.message')).toHaveLength(1);
    expect(
      watcher.events.filter((event) => event.name.startsWith('chat.')),
    ).toHaveLength(1);
    expect(
      await prisma.media.count({
        where: { ownerId: buyer.userId, purpose: 'chat.image' },
      }),
    ).toBe(0);
  });

  it('CHT-6: with feed off only opening answers FEATURE_DISABLED (feed); an existing conversation works', async () => {
    const { buyer, seller, id, listingId } = await pair('cht6-feed');
    await setFlags({ feed: false });
    const refused = await open(buyer, listingId).expect(404);
    expect(refused.body).toMatchObject({
      code: 'FEATURE_DISABLED',
      details: { feature: 'feed' },
    });
    // chat is checked first: both off names chat.
    await setFlags({ chat: false });
    const both = await open(buyer, listingId).expect(404);
    expect(both.body).toMatchObject({ details: { feature: 'chat' } });
    await setFlags({ chat: true });

    const message = await sent(buyer, id);
    await conversation(seller, id);
    expect((await messages(seller, id, '')).items.map((m) => m.id)).toEqual([
      message.id,
    ]);
    await read(seller, id, message.id).expect(200);
  });

  it('CHT-7: a non-participant gets 404 on the detail, messages, one message, send and read', async () => {
    const { buyer, id } = await pair('cht7');
    const message = await sent(buyer, id);
    const stranger = await customer('cht7-stranger');
    const auth = ['Authorization', as(stranger)] as const;
    for (const call of [
      http()
        .get(`/v1/customer/conversations/${id}`)
        .set(...auth),
      http()
        .get(`/v1/customer/conversations/${id}/messages`)
        .set(...auth),
      http()
        .get(`/v1/customer/conversations/${id}/messages/${message.id}`)
        .set(...auth),
      send(stranger, id),
      read(stranger, id, message.id),
    ]) {
      const response = await call;
      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ code: 'NOT_FOUND' });
    }
  });

  it('CHT-8: a resync with ?after= returns exactly the missed messages; the read ticks come back', async () => {
    const { buyer, seller, id } = await pair('cht8');
    const sellerSocket = await listen(seller, replicaUrl);
    const known = await sent(buyer, id, { body: 'قبل الانقطاع' });
    await until(() => named(sellerSocket, 'chat.message').length === 1);
    await disconnect(sellerSocket, seller);

    const missed = [];
    for (let index = 0; index < 3; index += 1)
      missed.push(await sent(buyer, id, { body: `فاتت ${index}` }));
    const resync = await messages(seller, id, `after=${known.id}&limit=20`);
    expect(resync.nextCursor).toBeNull();
    expect(resync.items.map((m) => m.id)).toEqual(missed.map((m) => m.id));
    expect(resync.items.every((m) => !m.sentByMe)).toBe(true);
    expect(await messages(seller, id, `after=${missed[2].id}`)).toEqual({
      items: [],
      nextCursor: null,
    });

    expect(
      (await conversation(buyer, id)).counterpartReadUpToMessageId,
    ).toBeNull();
    await read(seller, id, missed[1].id).expect(200);
    // The buyer reconnects and re-reads the conversation: ✓✓ up to the second missed one.
    const buyerSocket = await listen(buyer);
    expect((await conversation(buyer, id)).counterpartReadUpToMessageId).toBe(
      missed[1].id,
    );
    expect(buyerSocket.socket.connected).toBe(true);
  });

  it('CHT-8b: 40 parallel sends from both sides page with ?after= once each, in (createdAt, id) order', async () => {
    const { buyer, seller, id } = await pair('cht8b');
    const seed = await sent(buyer, id, { body: 'البداية' });
    const responses = await Promise.all(
      Array.from({ length: 40 }, (_, index) =>
        send(index % 2 === 0 ? buyer : seller, id, {
          body: `متزامنة ${index}`,
        }),
      ),
    );
    expect(responses.map((response) => response.status)).toEqual(
      Array(40).fill(200),
    );
    const sentIds = responses.map(
      (response) => (response.body as MessageBody).id,
    );

    const paged: MessageBody[] = [];
    let after = seed.id;
    for (;;) {
      const page = await messages(seller, id, `after=${after}&limit=7`);
      paged.push(...page.items);
      if (page.items.length < 7) break;
      after = page.items[page.items.length - 1].id;
    }
    expect(paged).toHaveLength(40);
    expect(new Set(paged.map((m) => m.id))).toEqual(new Set(sentIds));
    // Every createdAt is distinct (strictly after the previous message), so no tie is left to the random id.
    expect(new Set(paged.map((m) => m.createdAt)).size).toBe(40);
    expect(paged[0].createdAt > seed.createdAt).toBe(true);
    const order = (m: MessageBody) => `${m.createdAt}|${m.id}`;
    expect(paged.map(order)).toEqual([...paged.map(order)].sort());
  });

  it('CHT-9: reading clears the unread count, sets readAt for the sender, and sends chat.read to both', async () => {
    const { buyer, seller, id } = await pair('cht9');
    const one = await sent(buyer, id);
    const two = await sent(buyer, id);
    const own = await sent(seller, id);
    expect(await unread(seller)).toEqual({ conversations: 1, messages: 2 });
    expect((await conversation(seller, id)).unreadCount).toBe(2);
    const buyerSocket = await listen(buyer);
    const sellerSocket = await listen(seller, replicaUrl);

    const after = (await read(seller, id, two.id).expect(200))
      .body as ConversationBody;
    expect(after.unreadCount).toBe(0);
    expect(await unread(seller)).toEqual({ conversations: 0, messages: 0 });
    expect(await unread(buyer)).toEqual({ conversations: 1, messages: 1 });
    await until(
      () =>
        named(buyerSocket, 'chat.read').length === 1 &&
        named(sellerSocket, 'chat.read').length === 1,
    );
    expect(named(buyerSocket, 'chat.read')[0].payload).toEqual({
      conversationId: id,
      readerId: seller.userId,
      upToMessageId: two.id,
      readAt: expect.any(String) as string,
    });
    const asBuyer = await messages(buyer, id, '');
    const byId = new Map(asBuyer.items.map((m) => [m.id, m]));
    expect(byId.get(one.id)!.readAt).not.toBeNull();
    expect(byId.get(two.id)!.readAt).not.toBeNull();
    expect(byId.get(own.id)!.readAt).toBeNull();
    expect((await conversation(buyer, id)).counterpartReadUpToMessageId).toBe(
      two.id,
    );

    // Idempotent: nothing changed, so no second chat.read; a message of another conversation is refused.
    await read(seller, id, two.id).expect(200);
    const elsewhere = await pair('cht9-other');
    const foreign = await sent(elsewhere.buyer, elsewhere.id);
    const refused = await read(seller, id, foreign.id).expect(400);
    expect(refused.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [expect.objectContaining({ field: 'upToMessageId' })],
    });
    await read(buyer, id, own.id).expect(200);
    await until(() => named(sellerSocket, 'chat.read').length === 2);
    expect(named(sellerSocket, 'chat.read')[1].payload).toMatchObject({
      readerId: buyer.userId,
    });
  });

  it('CHT-10: an expired or removed listing leaves the conversation readable but read-only', async () => {
    const { buyer, seller, id, listingId } = await pair('cht10');
    const message = await sent(buyer, id);
    const key = `feed_listing:${listingId}`;
    contexts.get(key)!.preview = {
      ...ACTIVE,
      status: 'expired',
      available: false,
    };

    expect(await conversation(buyer, id)).toMatchObject({
      canSend: false,
      readOnlyReason: 'context_unavailable',
      context: { status: 'expired', available: false },
    });
    const refused = await send(seller, id).expect(409);
    expect(refused.body).toMatchObject({
      code: 'CONVERSATION_READ_ONLY',
      details: { reason: 'context_unavailable' },
    });
    expect((await messages(seller, id, '')).items.map((m) => m.id)).toEqual([
      message.id,
    ]);
    // Opening it again returns it, without the open rules.
    expect((await open(buyer, listingId).expect(200)).body).toMatchObject({
      id,
      canSend: false,
    });

    contexts.delete(key);
    expect((await conversation(seller, id)).context).toEqual({
      type: 'feed_listing',
      id: listingId,
      title: null,
      typeName: null,
      quantity: null,
      imageUrl: null,
      status: 'removed',
      available: false,
      priceHalalasPerUnit: null,
      unit: null,
      unitWeightKg: null,
    });
    await read(seller, id, message.id).expect(200);
    expect((await send(buyer, id).expect(409)).body).toMatchObject({
      details: { reason: 'context_unavailable' },
    });
  });

  it('a deactivated counterpart makes the conversation read-only', async () => {
    const { buyer, seller, id } = await pair('deactivated');
    await sent(buyer, id);
    await prisma.user.update({
      where: { id: seller.userId },
      data: { disabledAt: new Date() },
    });
    try {
      expect(await conversation(buyer, id)).toMatchObject({
        canSend: false,
        readOnlyReason: 'counterpart_deactivated',
      });
      const refused = await send(buyer, id).expect(409);
      expect(refused.body).toMatchObject({
        code: 'CONVERSATION_READ_ONLY',
        details: { reason: 'counterpart_deactivated' },
      });
      // A block outranks it.
      await blockAction(buyer, seller.userId, 'block').expect(200);
      expect((await conversation(buyer, id)).readOnlyReason).toBe(
        'blocked_by_me',
      );
    } finally {
      await prisma.user.update({
        where: { id: seller.userId },
        data: { disabledAt: null },
      });
    }
  });

  it('CHT-11: an image needs the caller’s own confirmed, unused chat.image; a valid one is signed and re-signed', async () => {
    const { buyer, seller, id } = await pair('cht11');
    const foreign = await journey.uploadedFile(
      seller,
      'customer',
      'chat.image',
      'png',
    );
    const pending = (
      await http()
        .post('/v1/customer/media/uploads')
        .set('Authorization', as(buyer))
        .send({ purpose: 'chat.image', contentType: 'image/png' })
        .expect(201)
    ).body as { mediaId: string };
    const otherPurpose = await journey.uploadedFile(
      buyer,
      'customer',
      'complaint.photo',
      'png',
    );
    for (const mediaId of [
      foreign,
      pending.mediaId,
      otherPurpose,
      randomUUID(),
    ]) {
      const refused = await send(buyer, id, { type: 'image', mediaId }).expect(
        400,
      );
      expect(refused.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [expect.objectContaining({ field: 'mediaId' })],
      });
    }
    const missing = await send(buyer, id, {
      type: 'image',
      body: undefined,
    }).expect(400);
    expect(missing.body).toMatchObject({ code: 'VALIDATION_FAILED' });

    const photo = await journey.uploadedFile(
      buyer,
      'customer',
      'chat.image',
      'png',
    );
    const image = await sent(buyer, id, {
      type: 'image',
      mediaId: photo,
      body: 'هذي صورة الحزمة',
    });
    expect(image).toMatchObject({ type: 'image', body: 'هذي صورة الحزمة' });
    expect(image.image).toMatchObject({ contentType: 'image/png' });
    expect(new Date(image.image!.expiresAt).getTime()).toBeGreaterThan(
      Date.now(),
    );
    expect(image.image!.url).toContain('-test/');
    const bare = await sent(buyer, id, {
      type: 'image',
      mediaId: await journey.uploadedFile(
        buyer,
        'customer',
        'chat.image',
        'png',
      ),
      body: '   ',
    });
    expect(bare.body).toBeNull();

    const reused = await send(buyer, id, {
      type: 'image',
      mediaId: photo,
    }).expect(400);
    expect(reused.body).toMatchObject({
      details: [expect.objectContaining({ field: 'mediaId' })],
    });

    const again = (
      await http()
        .get(`/v1/customer/conversations/${id}/messages/${image.id}`)
        .set('Authorization', as(seller))
        .expect(200)
    ).body as MessageBody;
    expect(again.image).toMatchObject({
      contentType: 'image/png',
      url: expect.any(String) as string,
    });
    expect(new Date(again.image!.expiresAt).getTime()).toBeGreaterThanOrEqual(
      new Date(image.image!.expiresAt).getTime(),
    );
    await prisma.media.delete({ where: { id: pending.mediaId } });
  });

  it('CHT-12: every action answers what the next GET answers (open, send, read, block, unblock)', async () => {
    const { buyer, seller, id, opened } = await pair('cht12');
    expect(await conversation(buyer, id)).toEqual(opened);

    const message = await sent(buyer, id);
    expect(
      (
        await http()
          .get(`/v1/customer/conversations/${id}/messages/${message.id}`)
          .set('Authorization', as(buyer))
          .expect(200)
      ).body,
    ).toEqual(message);

    const readBody = (await read(seller, id, message.id).expect(200))
      .body as ConversationBody;
    expect(await conversation(seller, id)).toEqual(readBody);

    const block = (await blockAction(seller, buyer.userId, 'block').expect(200))
      .body as object;
    expect(
      (
        await http()
          .get('/v1/customer/blocks')
          .set('Authorization', as(seller))
          .expect(200)
      ).body,
    ).toEqual({ items: [block], nextCursor: null });
    const unblock = (
      await blockAction(seller, buyer.userId, 'unblock').expect(200)
    ).body as object;
    expect(unblock).toEqual({
      userId: buyer.userId,
      name: null,
      blocked: false,
      blockedAt: null,
    });
    expect(await conversation(seller, id)).toMatchObject({
      blockedByMe: false,
      canSend: true,
    });
  });

  it('opens a buy request as the responding seller; refuses the caller’s own context and an unknown one', async () => {
    const requester = await customer('open-requester');
    const sellerUser = await customer('open-seller');
    const requestId = context(requester.userId, 'feed_buy_request', {
      title: null,
      imageUrl: null,
      status: 'open',
      unit: 'ton',
      unitWeightKg: null,
      priceHalalasPerUnit: null,
    });
    const opened = (
      await open(sellerUser, requestId, 'feed_buy_request').expect(200)
    ).body as ConversationBody;
    expect(opened).toMatchObject({
      myRole: 'seller',
      counterpart: { userId: requester.userId, name: null },
      context: {
        type: 'feed_buy_request',
        id: requestId,
        title: null,
        available: true,
      },
      lastMessage: null,
      unreadCount: 0,
      canSend: true,
      readOnlyReason: null,
    });
    expect(opened.lastMessageAt).toBe(opened.createdAt);

    const own = await open(requester, context(requester.userId)).expect(409);
    expect(own.body).toMatchObject({ code: 'CONVERSATION_SELF' });
    // Feed's FEED_LISTING_NOT_FOUND once #149 merges; the test resolver throws NOT_FOUND.
    const unknown = await open(requester, randomUUID()).expect(404);
    expect(unknown.body).toMatchObject({ code: 'NOT_FOUND' });
    const invalid = await open(requester, 'not-a-uuid', 'feed_post').expect(
      400,
    );
    expect(invalid.body).toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('hides an empty conversation from both lists and the badge until its first message', async () => {
    const { buyer, seller, id } = await pair('empty');
    expect(await listed(buyer)).not.toContain(id);
    expect(await listed(seller)).not.toContain(id);
    expect(await unread(seller)).toEqual({ conversations: 0, messages: 0 });

    const message = await sent(buyer, id);
    expect(await listed(buyer)).toEqual([id]);
    expect(await listed(seller)).toEqual([id]);
    const [item] = (
      (
        await http()
          .get('/v1/customer/conversations')
          .set('Authorization', as(seller))
          .expect(200)
      ).body as Page<ConversationBody>
    ).items;
    expect(item).toMatchObject({
      lastMessage: { id: message.id, sentByMe: false },
      unreadCount: 1,
      lastMessageAt: message.createdAt,
    });
    expect(await unread(seller)).toEqual({ conversations: 1, messages: 1 });
  });

  it('lists one context’s conversations, empty ones included, only with both filters (#998)', async () => {
    const { buyer, seller, listingId, id } = await pair('on-context');
    const onContext = (user: TestUser, query: Record<string, string>) =>
      http()
        .get('/v1/customer/conversations')
        .set('Authorization', as(user))
        .query(query);
    const ids = async (user: TestUser) =>
      (
        (
          await onContext(user, {
            contextType: 'feed_listing',
            contextId: listingId,
          }).expect(200)
        ).body as Page<ConversationBody>
      ).items.map((item) => item.id);

    expect(await listed(seller)).not.toContain(id);
    expect(await ids(seller)).toEqual([id]);
    expect(await ids(buyer)).toEqual([id]);
    const stranger = await customer('on-context-stranger');
    expect(await ids(stranger)).toEqual([]);
    for (const [query, field] of [
      [{ contextType: 'feed_listing' }, 'contextId'],
      [{ contextId: listingId }, 'contextType'],
      [{ contextType: 'order', contextId: listingId }, 'contextType'],
    ] as const) {
      const res = await onContext(seller, query);
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [expect.objectContaining({ field })],
      });
    }
  });

  it('validates cursor with after, and an after outside the conversation', async () => {
    const { buyer, id } = await pair('paging');
    const sentIds = [];
    for (let index = 0; index < 3; index += 1)
      sentIds.push((await sent(buyer, id)).id);
    const first = await messages(buyer, id, 'limit=2');
    expect(first.items.map((m) => m.id)).toEqual([sentIds[2], sentIds[1]]);
    expect(first.nextCursor).not.toBeNull();
    const second = await messages(
      buyer,
      id,
      `limit=2&cursor=${first.nextCursor}`,
    );
    expect(second).toEqual({
      items: [expect.objectContaining({ id: sentIds[0] })],
      nextCursor: null,
    });

    const both = await http()
      .get(
        `/v1/customer/conversations/${id}/messages?cursor=${first.nextCursor}&after=${sentIds[0]}`,
      )
      .set('Authorization', as(buyer))
      .expect(400);
    expect(both.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [expect.objectContaining({ field: 'after' })],
    });
    const outside = await http()
      .get(`/v1/customer/conversations/${id}/messages?after=${randomUUID()}`)
      .set('Authorization', as(buyer))
      .expect(400);
    expect(outside.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [expect.objectContaining({ field: 'after' })],
    });
  });
});
