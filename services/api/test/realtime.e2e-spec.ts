import type { AddressInfo } from 'node:net';
import { INestApplication } from '@nestjs/common';
import { io, type Socket } from 'socket.io-client';
import type request from 'supertest';
import type { App } from 'supertest/types';
import { ACCESS_TOKENS } from '@modules/auth/domain/ports/access-tokens.port';
import type { AccessTokens } from '@modules/auth/domain/ports/access-tokens.port';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { redisConfig } from '@config/redis.config';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import { LogCapture } from './support/log-capture';
import { holdRowLock } from './support/row-lock';
import { sent, type SentRequest } from './support/sent-request';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Notification = {
  orderId: string;
  vendorId?: string;
  status?: string;
  at?: string;
};

const ZONE = {
  type: 'Polygon',
  coordinates: [
    [
      [57, 21.5],
      [57.2, 21.5],
      [57.2, 21.7],
      [57, 21.7],
      [57, 21.5],
    ],
  ],
};
const INSIDE = { latitude: 21.6, longitude: 57.1 };
/** Sprint-1's acceptance: a committed order change reaches its room within a second. */
const WITHIN_MS = 1_000;

/**
 * The realtime gateway (ORD-API-3's socket) on the real application: who may connect,
 * which room a connection lands in, and that only a committed order change notifies.
 * Every notification is ids and a status only; the suites here also prove the
 * isolation, because customer B and vendor B are connected while vendor A's orders
 * move, and assert they hear nothing.
 */
describe('Realtime order notifications (e2e)', () => {
  let app: INestApplication<App>;
  let replica: INestApplication<App>;
  let replicaUrl: string;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let checkout: CheckoutSteps;
  let admin: TestUser;
  let ownerA: TestUser;
  let ownerB: TestUser;
  let vendorA: string;
  let vendorB: string;
  let customerB: TestUser;
  let options: CatalogOptions;
  let productId: string;
  let url: string;
  let counter = 0;
  const vendorIds: string[] = [];
  const zoneIds: string[] = [];
  /** Every connected socket, closed in afterAll. */
  const sockets: Socket[] = [];
  /** The app's captured log, printed in afterAll when it holds errors. */
  const logs = new LogCapture();

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    // The app's log, captured: a failure in CI names its cause, not a bare 500.
    // Notifications travel through Redis, so every app that shares a key prefix hears
    // them: this suite's apps get a prefix of their own, or the admins' room would also
    // hear the orders other suites place meanwhile. Still under the run's prefix, so the
    // run's cleanup removes its keys (scripts/e2e.mjs).
    const shared = redisConfig();
    const redis = {
      ...shared,
      keyPrefix: `${shared.keyPrefix}:realtime-suite`,
    };
    const overrides = [
      { provide: SMS_PORTS, useValue: [sms] },
      { provide: STORAGE_PORT, useValue: storage },
      { provide: redisConfig.KEY, useValue: redis },
    ];
    app = await createHttpApp({ logDestination: logs.stream, overrides });
    // A second process of the same API, as a second replica would be: its own socket
    // server, the same database and Redis.
    replica = await createHttpApp({ overrides });
    prisma = app.get(PrismaService);
    vendors = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, vendors);
    checkout = new CheckoutSteps(vendors, catalog);
    const first = await vendors.approvedVendor('realtime-a');
    const second = await vendors.approvedVendor('realtime-b');
    admin = first.admin;
    ownerA = first.owner;
    ownerB = second.owner;
    vendorA = first.vendorId;
    vendorB = second.vendorId;
    vendorIds.push(vendorA, vendorB);
    customerB = await vendors.customer('realtime-customer-b');
    options = await catalog.options(admin);
    productId = await catalog.published(ownerA, admin, options);
    const zone = await catalog.http
      .post('/v1/admin/coverage-zones')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        name: { ar: 'منطقة الوقت الحقيقي', en: 'Realtime zone' },
        city: 'الرياض',
        polygon: ZONE,
      })
      .expect(201);
    zoneIds.push((zone.body as { id: string }).id);
    // The gateway rides the app's HTTP server; e2e apps only init, so this suite
    // listens on its own port and every socket connects to it.
    await app.listen(0);
    const { port } = (
      app.getHttpServer() as { address(): AddressInfo }
    ).address();
    url = `http://127.0.0.1:${port}/rt`;
    await replica.listen(0);
    const other = (
      replica.getHttpServer() as { address(): AddressInfo }
    ).address();
    replicaUrl = `http://127.0.0.1:${other.port}/rt`;
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    // The captured log's error lines: a failure in CI names its cause, not a bare 500.
    for (const line of logs.lines) {
      if (Number(line.level) >= 40) {
        console.log('realtime suite log:', JSON.stringify(line));
      }
    }
    for (const socket of sockets) {
      socket.disconnect();
    }
    await replica.close();
    await app.close();
    const orders = await prisma.order.findMany({
      where: { vendorId: { in: vendorIds } },
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: {
        action: 'orders.status.transitioned',
        entityId: { in: orders.map((order) => order.id) },
      },
    });
    await prisma.order.deleteMany({ where: { vendorId: { in: vendorIds } } });
    await prisma.auditLog.deleteMany({ where: { entityId: { in: zoneIds } } });
    await prisma.coverageZone.deleteMany({ where: { id: { in: zoneIds } } });
    await catalog.cleanUp();
    await vendors.cleanUp();
  });

  const bearer = (user: TestUser): [string, string] => [
    'Authorization',
    `Bearer ${user.accessToken}`,
  ];

  /** Connects and resolves once the server has accepted (or refused) the handshake. */
  async function connect(
    token?: string,
    extraHeaders: Record<string, string> = {},
    target = url,
  ): Promise<{ socket: Socket; error?: string }> {
    const socket = io(target, {
      auth: token === undefined ? undefined : { token },
      extraHeaders,
      transports: ['websocket'],
      reconnection: false,
      timeout: 5_000,
    });
    const outcome: { socket: Socket; error?: string } = await new Promise(
      (resolve) => {
        socket.once('connect', () => resolve({ socket }));
        socket.once('connect_error', (error) =>
          resolve({ socket, error: String(error) }),
        );
      },
    );
    sockets.push(socket);
    if (outcome.error === undefined) {
      socket.on('connect_error', (error) => {
        // A connected client that later loses the server is the reconnect path, not
        // this suite's subject; log it so a mid-test drop is visible in the output.
        socket.emit('test:dropped', String(error));
      });
    }
    return outcome;
  }

  /** A connected client that records `order.created` and `order.updated`. */
  async function listener(
    token: string,
    target = url,
  ): Promise<{
    socket: Socket;
    created: Notification[];
    updated: Notification[];
  }> {
    const { socket, error } = await connect(token, {}, target);
    expect(error).toBeUndefined();
    const created: Notification[] = [];
    const updated: Notification[] = [];
    socket.on('order.created', (payload: Notification) =>
      created.push(payload),
    );
    socket.on('order.updated', (payload: Notification) =>
      updated.push(payload),
    );
    return { socket, created, updated };
  }

  /** Resolves once `check` holds, or rejects past `withinMs` (the acceptance's bound). */
  async function until(
    check: () => boolean,
    withinMs = WITHIN_MS,
  ): Promise<void> {
    const started = Date.now();
    for (;;) {
      if (check()) {
        return;
      }
      if (Date.now() - started > withinMs) {
        throw new Error('A notification this suite expected never arrived');
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  /** A delivery order at store A by a fresh customer, through the real placement. */
  async function placeAtA(
    onCustomer?: (user: TestUser) => Promise<void>,
  ): Promise<{
    user: TestUser;
    order: PlacedOrderBody['order'];
  }> {
    counter += 1;
    const user = await checkout.namedCustomer(`realtime-customer-${counter}`);
    await onCustomer?.(user);
    await checkout.addToCart(user, productId, options, 1);
    await checkout.chooseFulfilment(
      user,
      'delivery',
      'first',
      undefined,
      INSIDE,
    );
    const response = await checkout.place(user).expect(201);
    return {
      user,
      order: (response.body as PlacedOrderBody).order,
    };
  }

  const vendorTransition = (
    user: TestUser,
    orderId: string,
    body: object,
  ): request.Test =>
    vendors.http
      .post(`/v1/vendor/orders/${orderId}/transition`)
      .set(...bearer(user))
      .send(body);

  it('refuses a connection without a token, with a token that is not ours, and an expired one', async () => {
    const anonymous = await connect();
    expect(anonymous.error).toBeDefined();

    const foreign = await connect('not-one-of-ours');
    expect(foreign.error).toBeDefined();

    // An expired token, signed by the app's own signer with a past moment.
    const tokens = app.get<AccessTokens>(ACCESS_TOKENS);
    const user: AuthenticatedUser = {
      userId: customerB.userId,
      sessionId: '00000000-0000-4000-8000-000000000001',
      audience: 'customer',
      organisationId: null,
    };
    const expired = await tokens.sign(user, new Date('2020-01-01T00:00:00Z'));
    const past = await connect(expired);
    expect(past.error).toBeDefined();
  });

  it('refuses a browser origin CORS_ORIGINS does not list, and accepts without one', async () => {
    const browser = await connect(customerB.accessToken, {
      Origin: 'https://someone.example.com',
    });
    expect(browser.error).toBeDefined();

    const appClient = await connect(customerB.accessToken);
    expect(appClient.error).toBeUndefined();
  });

  it("notifies the order's store and the admins, and no one else, when it is placed", async () => {
    const [storeA, storeB, adminRoom, otherCustomer] = await Promise.all([
      listener(ownerA.accessToken),
      listener(ownerB.accessToken),
      listener(admin.accessToken),
      listener(customerB.accessToken),
    ]);
    let ownCustomer: Awaited<ReturnType<typeof listener>> | undefined;
    const { order } = await placeAtA(async (user) => {
      ownCustomer = await listener(user.accessToken);
    });

    await until(
      () =>
        storeA.created.length === 1 &&
        adminRoom.created.length === 1 &&
        ownCustomer?.updated.length === 1,
    );
    expect(storeA.created[0]).toMatchObject({
      orderId: order.id,
      vendorId: vendorA,
    });
    expect(adminRoom.created[0]).toMatchObject({ orderId: order.id });
    // The payload is ids only: no customer, no address, no order object.
    expect(storeA.created[0]).toEqual({ orderId: order.id, vendorId: vendorA });
    expect(storeB.created).toHaveLength(0);
    expect(otherCustomer.created).toHaveLength(0);
    expect(otherCustomer.updated).toHaveLength(0);
    expect(ownCustomer?.updated).toEqual([{ orderId: order.id }]);
  });

  it("notifies the store, the admins and the order's own customer of a status change — never another customer or store", async () => {
    const { user: customerA, order } = await placeAtA();
    const [storeA, storeB, adminRoom, ownCustomer, otherCustomer] =
      await Promise.all([
        listener(ownerA.accessToken),
        listener(ownerB.accessToken),
        listener(admin.accessToken),
        listener(customerA.accessToken),
        listener(customerB.accessToken),
      ]);

    const moved = await vendorTransition(ownerA, order.id, {
      to: 'confirmed',
    }).expect(200);
    expect((moved.body as { status: string }).status).toBe('confirmed');

    await until(
      () =>
        storeA.updated.length === 1 &&
        adminRoom.updated.length === 1 &&
        ownCustomer.updated.length === 1,
    );
    const expected = { orderId: order.id, status: 'confirmed' };
    expect(storeA.updated[0]).toMatchObject(expected);
    expect(adminRoom.updated[0]).toMatchObject(expected);
    expect(ownCustomer.updated[0]).toMatchObject(expected);
    expect(storeA.updated[0]).toHaveProperty('at');
    // Isolation: the other store and the other customer heard nothing at all.
    expect(storeB.updated).toHaveLength(0);
    expect(otherCustomer.updated).toHaveLength(0);
  });

  it("notifies a store of its own customer's order at that store only", async () => {
    const [storeA, storeB] = await Promise.all([
      listener(ownerA.accessToken),
      listener(ownerB.accessToken),
    ]);
    // Store B's own product, ordered by its own customer; store A must not hear.
    const productB = await catalog.published(ownerB, admin, options);
    const userB = await checkout.namedCustomer(`realtime-store-b-${counter}`);
    await checkout.addToCart(userB, productB, options, 1);
    await checkout.chooseFulfilment(
      userB,
      'delivery',
      'first',
      undefined,
      INSIDE,
    );
    const response = await checkout.place(userB).expect(201);
    const order = (response.body as PlacedOrderBody).order;

    await until(() => storeB.created.length === 1);
    expect(storeB.created[0]).toEqual({
      orderId: order.id,
      vendorId: vendorB,
    });
    // Store A never heard store B's order.
    expect(storeA.created).toHaveLength(0);
  });

  it('reaches a client connected to another process of the API, once', async () => {
    const { user: customerA, order } = await placeAtA();
    const [elsewhere, here, otherCustomer] = await Promise.all([
      listener(customerA.accessToken, replicaUrl),
      listener(customerA.accessToken),
      listener(customerB.accessToken, replicaUrl),
    ]);

    // The order changes through the first process; the customer's socket is on the second.
    await vendorTransition(ownerA, order.id, { to: 'confirmed' }).expect(200);

    await until(
      () => elsewhere.updated.length === 1 && here.updated.length === 1,
    );
    const expected = { orderId: order.id, status: 'confirmed' };
    expect(elsewhere.updated[0]).toMatchObject(expected);
    expect(here.updated[0]).toMatchObject(expected);
    // Each process delivers a publication once, and only to the order's own room.
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(elsewhere.updated).toHaveLength(1);
    expect(here.updated).toHaveLength(1);
    expect(otherCustomer.updated).toHaveLength(0);
  });

  it('publishes only the transition that committed: a rolled-back move stays silent', async () => {
    const { order } = await placeAtA();
    const adminRoom = await listener(admin.accessToken);

    // Two moves race on the order row; one commits, the other rolls back.
    const lock = await holdRowLock(prisma, 'orders', order.id);
    let confirm!: SentRequest;
    let cancel!: SentRequest;
    try {
      confirm = sent(vendorTransition(ownerA, order.id, { to: 'confirmed' }));
      cancel = sent(
        vendorTransition(ownerA, order.id, {
          to: 'cancelled',
          note: 'رفض متزامن',
        }),
      );
      await lock.waitForWaiters(2);
    } finally {
      await lock.release();
    }
    const results = await Promise.all([confirm.response, cancel.response]);
    expect(results.map((response) => response.status).sort()).toEqual([
      200, 409,
    ]);

    // Exactly the committed move was published — one notification, its status.
    await until(() => adminRoom.updated.length === 1);
    const [theOnly] = adminRoom.updated;
    expect(
      results.find((response) => response.status === 200)!.body,
    ).toMatchObject({
      status: theOnly.status,
    });
    // And nothing else arrives for the loser.
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(adminRoom.updated).toHaveLength(1);
  });
});
