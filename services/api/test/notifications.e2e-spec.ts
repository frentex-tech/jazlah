import { getQueueToken } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { OutboxStore } from '@infra/database/outbox-store';
import { DbContext } from '@infra/database/db-context';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { buildJobId } from '@infra/queue/build-job-id';
import { waitForWorkerEvent } from './support/wait-for-worker-event';
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import { Money } from '@common/money/money';
import { PrismaService } from '@infra/database/prisma.service';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import {
  NOTIFICATION_PROVIDER,
  FakePushProvider,
} from '@integrations/push/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CreateOrderUseCase, TransitionOrderUseCase } from '@modules/orders';
import {
  NotificationProcessor,
  RelayNotificationsUseCase,
  NOTIFICATION_DELIVERIES,
  type NotificationDeliveryRepository,
  MaterializeNotificationUseCase,
  SendNotificationUseCase,
} from '@modules/notifications';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

describe('Customer notifications (CI only)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let vendorId: string;
  let owner: TestUser;
  let admin: TestUser;
  const push = new FakePushProvider();
  const sms = new FakeSmsProvider();
  const orderIds: string[] = [];
  const users: string[] = [];
  beforeAll(async () => {
    const storage = new FakeStorageProvider();
    const apiOnly = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: NOTIFICATION_PROVIDER, useValue: push },
        { provide: STORAGE_PORT, useValue: storage },
      ],
    });
    expect(apiOnly.get(NotificationProcessor)).not.toBeInstanceOf(
      NotificationProcessor,
    );
    await apiOnly.close();
    app = await createHttpApp({
      workers: [NotificationProcessor],
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: NOTIFICATION_PROVIDER, useValue: push },
        { provide: STORAGE_PORT, useValue: storage },
      ],
    });
    prisma = app.get(PrismaService);
    // Other e2e suites share the DB. Only this suite's committed facts may be relayed by its worker.
    jest.spyOn(app.get(OutboxStore), 'pending').mockImplementation((topic) =>
      app.get(DbContext).client.outboxEvent.findMany({
        where: {
          topic,
          processedAt: null,
          OR: users.map((userId) => ({
            payload: { path: ['userId'], equals: userId },
          })),
        },
        orderBy: { createdAt: 'asc' },
        take: 100,
      }),
    );
    journey = new VendorJourney(app, sms, storage);
    ({ vendorId, owner, admin } =
      await journey.approvedVendor('notifications'));
  });
  afterAll(async () => {
    if (!app) return;
    const ids = [...users, owner?.userId, admin?.userId].filter(
      (id): id is string => id !== undefined,
    );
    await app.get(NotificationProcessor).worker.pause();
    const queue = app.get<Queue>(getQueueToken(QUEUE_NAMES.notifications));
    const facts = await prisma.outboxEvent.findMany({
      where: {
        OR: ids.map((userId) => ({
          payload: { path: ['userId'], equals: userId },
        })),
      },
      select: { id: true },
    });
    const attempts = await prisma.notificationDelivery.findMany({
      where: { notification: { userId: { in: ids } } },
      select: { id: true },
    });
    for (const fact of facts)
      await (
        await queue.getJob(buildJobId('notification-event', fact.id))
      )?.remove();
    for (const attempt of attempts)
      await (
        await queue.getJob(buildJobId('notification-delivery', attempt.id))
      )?.remove();
    // Delete only this suite's outbox facts, never another suite's rows.
    for (const id of ids)
      await prisma.outboxEvent.deleteMany({
        where: { payload: { path: ['userId'], equals: id } },
      });
    const shipments = await prisma.shipment.findMany({
      where: { orderId: { in: orderIds } },
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: {
        entityId: { in: [...orderIds, ...shipments.map(({ id }) => id)] },
      },
    });
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
    await journey.cleanUp();
    await app.close();
    jest.restoreAllMocks();
  });
  const bearer = (user: TestUser): [string, string] => [
    'Authorization',
    `Bearer ${user.accessToken}`,
  ];
  async function customer(label: string) {
    const user = await journey.customer(label);
    users.push(user.userId);
    return user;
  }
  async function register(
    user: TestUser,
    token = `test-registration-${randomUUID()}`,
  ) {
    const response = await journey.http
      .post('/v1/customer/devices')
      .set(...bearer(user))
      .send({ fcmToken: token, platform: 'ios', appVersion: 'test' })
      .expect(201);
    return response.body as { id: string };
  }
  async function order(user: TestUser, paymentMethod: 'cod' | 'card' = 'cod') {
    const productId = randomUUID();
    const sizeId = randomUUID();
    const result = await app.get(CreateOrderUseCase).execute({
      userId: user.userId,
      vendorId,
      customer: { name: 'Notification test', phone: user.phone },
      vendor: {
        name: { ar: 'متجر', en: 'Store' },
        phone: null,
        location: null,
        city: null,
        logoUrl: null,
      },
      commissionBasisPoints: 0,
      orderType: 'ready_meat',
      lines: [
        {
          productId,
          sizeId,
          quantity: 1,
          unitPrice: Money.of(100),
          packaging: null,
          notes: null,
          cookDishId: null,
          imageUrl: null,
          names: {
            name: { ar: 'لحم', en: 'Meat' },
            size: { id: sizeId, approxWeightGrams: 1000, tag: null },
            cutting: null,
            exclusions: [],
            cook: null,
            dish: null,
          },
        },
      ],
      fulfilment: 'delivery',
      fulfilmentDate: '2026-12-20',
      window: { start: '10:00', end: '12:00' },
      adhaSlotId: null,
      savedAddressId: null,
      address: {
        label: 'test',
        location: { latitude: 24, longitude: 46 },
        city: null,
        district: null,
        street: null,
        building: null,
        shortNationalAddress: null,
        driverInstructions: null,
      },
      pickupPoint: null,
      deliveryFee: Money.zero(),
      discount: Money.zero(),
      pointsDiscount: Money.zero(),
      couponCode: null,
      paymentMethod,
      notes: null,
      carcasses: 0,
    });
    orderIds.push(result.id);
    return result;
  }
  async function materialize(user: TestUser) {
    const events = await prisma.outboxEvent.findMany({
      where: { payload: { path: ['userId'], equals: user.userId } },
      orderBy: { createdAt: 'asc' },
    });
    for (const event of events)
      await app.get(MaterializeNotificationUseCase).execute(event.id);
    return events;
  }
  it('registers once, transfers a token, refuses a foreign delete and accepts its owner', async () => {
    const first = await customer('device-first');
    const second = await customer('device-second');
    const token = `test-registration-${randomUUID()}`;
    const device = await register(first, token);
    expect(await register(first, token)).toEqual(device);
    expect(await register(second, token)).toEqual(device);
    await journey.http
      .delete(`/v1/customer/devices/${device.id}`)
      .set(...bearer(first))
      .expect(404);
    await journey.http
      .delete(`/v1/customer/devices/${device.id}`)
      .set(...bearer(second))
      .expect(204);
    expect(await prisma.device.count({ where: { token } })).toBe(0);
  });
  it('rejects unauthenticated and invalid device/inbox requests', async () => {
    for (const path of [
      '/v1/customer/notifications',
      '/v1/customer/notifications/unread-count',
    ])
      await journey.http.get(path).expect(401);
    await journey.http.post('/v1/customer/devices').send({}).expect(401);
    const user = await customer('invalid');
    await journey.http
      .post('/v1/customer/devices')
      .set(...bearer(user))
      .send({ fcmToken: '', platform: 'bad', appVersion: '' })
      .expect(400);
    await journey.http
      .post('/v1/customer/devices')
      .set(...bearer(user))
      .send({
        fcmToken: '界'.repeat(1024),
        platform: 'ios',
        appVersion: 'test',
      })
      .expect(400);
    await journey.http
      .get('/v1/customer/notifications?cursor=bad')
      .set(...bearer(user))
      .expect(400);
    await journey.http
      .post('/v1/customer/notifications/bad/read')
      .set(...bearer(user))
      .expect(400);
  });
  it('commits a localized inbox and fake push after a real state transition, with idempotent reads', async () => {
    const user = await customer('localized');
    const other = await customer('foreign');
    await register(user);
    await journey.http
      .patch('/v1/customer/profile')
      .set(...bearer(user))
      .send({ fullName: 'Notification customer', preferredLanguage: 'en' })
      .expect(200);
    const placed = await order(user);
    await app.get(TransitionOrderUseCase).execute(placed.id, 'confirmed', {
      type: 'vendor',
      id: owner.userId,
      vendorId,
    });
    const events = await prisma.outboxEvent.findMany({
      where: { payload: { path: ['userId'], equals: user.userId } },
    });
    const worker = app.get(NotificationProcessor).worker;
    const due = jest
      .spyOn(
        app.get<NotificationDeliveryRepository>(NOTIFICATION_DELIVERIES),
        'due',
      )
      .mockResolvedValueOnce([]);
    const materialized = events.map((event) =>
      waitForWorkerEvent(
        worker,
        'completed',
        (job) => job.id === buildJobId('notification-event', event.id),
      ),
    );
    await app.get(RelayNotificationsUseCase).execute();
    await Promise.all(materialized);
    due.mockRestore();
    await materialize(user);
    expect(events).toHaveLength(1);
    const notification = await prisma.notification.findFirst({
      where: { userId: user.userId },
    });
    expect(notification).not.toBeNull();
    const deliveries = await prisma.notificationDelivery.findMany({
      where: { notification: { userId: user.userId } },
    });
    const sent = deliveries.map((delivery) =>
      waitForWorkerEvent(
        worker,
        'completed',
        (job) => job.id === buildJobId('notification-delivery', delivery.id),
      ),
    );
    await app.get(RelayNotificationsUseCase).execute();
    await Promise.all(sent);
    expect(
      push.calls.find((call) => call.data?.id === placed.id),
    ).toMatchObject({
      title: 'Order confirmed',
      data: { route: 'order', id: placed.id },
    });
    expect(
      await prisma.notification.count({ where: { userId: user.userId } }),
    ).toBe(1);
    const list = await journey.http
      .get('/v1/customer/notifications?limit=1')
      .set(...bearer(user))
      .expect(200);
    expect(list.body as unknown).toMatchObject({
      items: [
        { id: notification?.id, data: { route: 'order', id: placed.id } },
      ],
      nextCursor: null,
    });
    await journey.http
      .post(`/v1/customer/notifications/${notification?.id}/read`)
      .set(...bearer(other))
      .expect(404);
    const unread = await journey.http
      .get('/v1/customer/notifications/unread-count')
      .set(...bearer(user))
      .expect(200);
    expect(unread.body as unknown).toEqual({ count: 1 });
    await journey.http
      .post(`/v1/customer/notifications/${notification?.id}/read`)
      .set(...bearer(user))
      .expect(204);
    await journey.http
      .post(`/v1/customer/notifications/${notification?.id}/read`)
      .set(...bearer(user))
      .expect(204);
    await journey.http
      .post('/v1/customer/notifications/read-all')
      .set(...bearer(user))
      .expect(204);
    const read = await journey.http
      .get('/v1/customer/notifications/unread-count')
      .set(...bearer(user))
      .expect(200);
    expect(read.body as unknown).toEqual({ count: 0 });
  });
  it('rolls back the history and outbox together and creates no notification for pending payment', async () => {
    const user = await customer('rollback');
    const placed = await order(user);
    await expect(
      app.get(TransactionRunner).run(async () => {
        await app.get(TransitionOrderUseCase).execute(placed.id, 'confirmed', {
          type: 'vendor',
          id: owner.userId,
          vendorId,
        });
        throw new Error('rollback probe');
      }),
    ).rejects.toThrow('rollback probe');
    expect(await materialize(user)).toHaveLength(0);
    expect(
      (await prisma.order.findUnique({ where: { id: placed.id } }))?.status,
    ).toBe('new');
    await order(user, 'card');
    expect(await materialize(user)).toHaveLength(0);
  });
  it('creates an inbox entry and SMS delivery when a shipment goes in transit', async () => {
    const user = await customer('shipment-in-transit');
    const placed = await order(user);
    const transition = app.get(TransitionOrderUseCase);
    for (const status of ['confirmed', 'preparing', 'ready'] as const)
      await transition.execute(placed.id, status, {
        type: 'vendor',
        id: owner.userId,
        vendorId,
      });
    const shipment = await prisma.shipment.findFirstOrThrow({
      where: { orderId: placed.id, active: true },
    });
    const path = `/v1/admin/shipments/${shipment.id}`;
    await journey.http
      .post(`${path}/assign`)
      .set(...bearer(admin))
      .send({ courierName: 'Test courier', courierPhone: '+966500000123' })
      .expect(200);
    for (const status of ['picked_up', 'in_transit'])
      await journey.http
        .post(`${path}/status`)
        .set(...bearer(admin))
        .send({ status })
        .expect(200);

    await materialize(user);

    const inbox = await prisma.notification.findMany({
      where: {
        userId: user.userId,
        orderId: placed.id,
        type: 'out_for_delivery',
      },
    });
    expect(inbox).toHaveLength(1);
    expect(
      await prisma.notificationDelivery.count({
        where: { notificationId: inbox[0].id, channel: 'sms' },
      }),
    ).toBe(1);
  });
  it('gives redelivery a new history identity, and defaults push language to Arabic', async () => {
    const user = await customer('redelivery');
    await register(user);
    const placed = await order(user);
    const transition = app.get(TransitionOrderUseCase);
    for (const to of [
      'confirmed',
      'preparing',
      'ready',
      'picked_up',
      'out_for_delivery',
      'delivery_failed',
    ] as const)
      await transition.execute(placed.id, to, {
        type: 'vendor',
        id: owner.userId,
        vendorId,
      });
    await transition.execute(placed.id, 'out_for_delivery', {
      type: 'admin',
      id: admin.userId,
    });
    const events = await materialize(user);
    expect(
      events.filter(
        (event) =>
          (event.payload as { kind: string }).kind === 'out_for_delivery',
      ),
    ).toHaveLength(2);
    expect(new Set(events.map((event) => event.sourceKey)).size).toBe(
      events.length,
    );
    const delivery = await prisma.notificationDelivery.findFirst({
      where: {
        channel: 'push',
        notification: { userId: user.userId, type: 'confirmed' },
      },
    });
    if (!delivery) throw new Error('missing push delivery');
    await app
      .get(SendNotificationUseCase)
      .execute(delivery.id, new AbortController().signal);
    expect(push.calls.find((call) => call.data?.id === placed.id)?.title).toBe(
      'تأكد طلبك',
    );
  });
  it('prunes an invalid registration and never retries an accepted device', async () => {
    const user = await customer('partial-delivery');
    const acceptedToken = `test-registration-${randomUUID()}`;
    const invalidToken = `test-registration-${randomUUID()}`;
    await register(user, acceptedToken);
    const invalid = await register(user, invalidToken);
    push.failures.set(invalidToken, {
      destination: invalidToken,
      accepted: false,
      reason: 'invalid-destination',
      retryable: false,
    });
    const placed = await order(user);
    await app.get(TransitionOrderUseCase).execute(placed.id, 'confirmed', {
      type: 'vendor',
      id: owner.userId,
      vendorId,
    });
    await materialize(user);
    const deliveries = await prisma.notificationDelivery.findMany({
      where: { channel: 'push', notification: { userId: user.userId } },
    });
    for (const delivery of deliveries)
      await app
        .get(SendNotificationUseCase)
        .execute(delivery.id, new AbortController().signal);
    for (const delivery of deliveries)
      await app
        .get(SendNotificationUseCase)
        .execute(delivery.id, new AbortController().signal);
    expect(
      await prisma.device.findUnique({ where: { id: invalid.id } }),
    ).toBeNull();
    expect(
      push.calls.filter((call) => call.destinations.includes(acceptedToken)),
    ).toHaveLength(1);
    expect(
      await prisma.notificationDelivery.count({
        where: {
          notification: { userId: user.userId },
          status: 'failed',
          failureReason: 'invalid-destination',
        },
      }),
    ).toBe(1);
    push.failures.delete(invalidToken);
  });
  it('pages its own inbox without duplicates or foreign entries', async () => {
    const user = await customer('paging');
    const foreign = await customer('paging-foreign');
    for (const ownerId of [user.userId, user.userId, foreign.userId])
      await prisma.notification.create({
        data: {
          eventId: randomUUID(),
          userId: ownerId,
          type: 'ready',
          templateVersion: 1,
          titleAr: 'جاهز',
          titleEn: 'Ready',
          bodyAr: 'جاهز',
          bodyEn: 'Ready',
          orderId: randomUUID(),
        },
      });
    const first = await journey.http
      .get('/v1/customer/notifications?limit=1')
      .set(...bearer(user))
      .expect(200);
    const page = first.body as { items: { id: string }[]; nextCursor: string };
    expect(page.nextCursor).toBeTruthy();
    const second = await journey.http
      .get('/v1/customer/notifications')
      .query({ limit: 1, cursor: page.nextCursor })
      .set(...bearer(user))
      .expect(200);
    const next = second.body as {
      items: { id: string }[];
      nextCursor: string | null;
    };
    expect(next.nextCursor).toBeNull();
    expect(next.items[0]?.id).not.toBe(page.items[0]?.id);
    await journey.http
      .post('/v1/customer/notifications/read-all')
      .set(...bearer(user))
      .expect(204);
    expect(
      await prisma.notification.count({
        where: { userId: foreign.userId, readAt: null },
      }),
    ).toBe(1);
  });
  it('gives every inbox item a non-empty data.id, for legacy order rows, charity_executed, complaint_resolved and campaigns', async () => {
    const user = await customer('targets');
    const legacyOrderId = randomUUID();
    const sacrificeId = randomUUID();
    const complaintOrderId = randomUUID();
    const campaign = await prisma.campaign.create({
      data: {
        titleAr: 'عرض',
        titleEn: 'Offer',
        bodyAr: 'خصم',
        bodyEn: 'Discount',
        segmentKind: 'all',
        status: 'sent',
      },
    });
    await prisma.notification.create({
      data: {
        eventId: campaign.id,
        userId: user.userId,
        type: 'campaign',
        templateVersion: 1,
        titleAr: 'عرض',
        titleEn: 'Offer',
        bodyAr: 'خصم',
        bodyEn: 'Discount',
        campaignId: campaign.id,
      },
    });
    await prisma.notification.create({
      data: {
        eventId: randomUUID(),
        userId: user.userId,
        type: 'ready',
        templateVersion: 1,
        titleAr: 'جاهز',
        titleEn: 'Ready',
        bodyAr: 'جاهز',
        bodyEn: 'Ready',
        orderId: legacyOrderId,
      },
    });
    await prisma.outboxEvent.create({
      data: {
        sourceKey: `test-charity-executed:${sacrificeId}:${user.userId}`,
        topic: 'notifications.transactional',
        payload: {
          userId: user.userId,
          kind: 'charity_executed',
          charitySacrificeId: sacrificeId,
        },
      },
    });
    // As AdminComplaintsService writes it when a complaint is resolved.
    await prisma.outboxEvent.create({
      data: {
        sourceKey: `complaint:${randomUUID()}:resolved`,
        topic: 'notifications.transactional',
        payload: {
          userId: user.userId,
          orderId: complaintOrderId,
          kind: 'complaint_resolved',
        },
      },
    });
    await materialize(user);
    const list = await journey.http
      .get('/v1/customer/notifications')
      .set(...bearer(user))
      .expect(200);
    const items = (
      list.body as {
        items: { type: string; data: { route: string; id: unknown } }[];
      }
    ).items;
    await prisma.campaign.delete({ where: { id: campaign.id } });
    expect(items).toHaveLength(4);
    for (const item of items) {
      expect(typeof item.data.id).toBe('string');
      expect(item.data.id).not.toBe('');
    }
    expect(items.map(({ type, data }) => ({ type, data }))).toEqual(
      expect.arrayContaining([
        { type: 'ready', data: { route: 'order', id: legacyOrderId } },
        {
          type: 'charity_executed',
          data: { route: 'charity', id: sacrificeId },
        },
        { type: 'campaign', data: { route: 'campaign', id: campaign.id } },
        {
          type: 'complaint_resolved',
          data: { route: 'order', id: complaintOrderId },
        },
      ]),
    );
    // The database itself refuses an inbox row without a target.
    await expect(
      prisma.notification.create({
        data: {
          eventId: randomUUID(),
          userId: user.userId,
          type: 'ready',
          templateVersion: 1,
          titleAr: 'جاهز',
          titleEn: 'Ready',
          bodyAr: 'جاهز',
          bodyEn: 'Ready',
        },
      }),
    ).rejects.toThrow();
  });
  it('never sends an old queued notification to a transferred registration', async () => {
    const first = await customer('queued-owner');
    const second = await customer('queued-new-owner');
    const token = `test-registration-${randomUUID()}`;
    await register(first, token);
    const placed = await order(first);
    await app.get(TransitionOrderUseCase).execute(placed.id, 'confirmed', {
      type: 'vendor',
      id: owner.userId,
      vendorId,
    });
    await materialize(first);
    const delivery = await prisma.notificationDelivery.findFirst({
      where: { channel: 'push', notification: { userId: first.userId } },
    });
    if (!delivery) throw new Error('missing queued delivery');
    await register(second, token);
    await app
      .get(SendNotificationUseCase)
      .execute(delivery.id, new AbortController().signal);
    expect(
      push.calls.filter((call) => call.data?.id === placed.id),
    ).toHaveLength(0);
    expect(
      (
        await prisma.notificationDelivery.findUnique({
          where: { id: delivery.id },
        })
      )?.failureReason,
    ).toBe('destination-unavailable');
  });
  it('claims a delivery once under concurrent executions', async () => {
    const user = await customer('concurrent-send');
    const token = `test-registration-${randomUUID()}`;
    await register(user, token);
    const placed = await order(user);
    await app.get(TransitionOrderUseCase).execute(placed.id, 'confirmed', {
      type: 'vendor',
      id: owner.userId,
      vendorId,
    });
    await materialize(user);
    const delivery = await prisma.notificationDelivery.findFirst({
      where: { channel: 'push', notification: { userId: user.userId } },
    });
    if (!delivery) throw new Error('missing concurrent delivery');
    await Promise.all(
      [1, 2].map(() =>
        app
          .get(SendNotificationUseCase)
          .execute(delivery.id, new AbortController().signal),
      ),
    );
    expect(
      push.calls.filter((call) => call.destinations.includes(token)),
    ).toHaveLength(1);
  });
  it('erases devices and inbox inside account deletion', async () => {
    const user = await customer('erase');
    await register(user);
    await prisma.notification.create({
      data: {
        eventId: randomUUID(),
        userId: user.userId,
        type: 'delivered',
        templateVersion: 1,
        titleAr: 'وصل',
        titleEn: 'Delivered',
        bodyAr: 'وصل',
        bodyEn: 'Delivered',
        orderId: randomUUID(),
      },
    });
    await journey.http
      .delete('/v1/customer/me')
      .set(...bearer(user))
      .expect(204);
    expect(await prisma.device.count({ where: { userId: user.userId } })).toBe(
      0,
    );
    expect(
      await prisma.notification.count({ where: { userId: user.userId } }),
    ).toBe(0);
  });
});
