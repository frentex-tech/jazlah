import type { INestApplication } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type request from 'supertest';
import type { App } from 'supertest/types';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import {
  FindCustomerOrderUseCase,
  TransitionOrderUseCase,
} from '@modules/orders';
import { holdRowLock } from './support/row-lock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type CartBody = {
  totalHalalas: number;
  lines: { id: string; unitPriceHalalas: number }[];
  issues: { code: string; lineId: string }[];
};

/** Squares at a latitude and longitude no other suite draws zones at. */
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
const OUTSIDE = { latitude: 21.6, longitude: 58.1 };

/**
 * Placing an order end to end (ORD-API-1): cash on delivery from the server cart, in one
 * transaction keyed by `Idempotency-Key`. The operations settings are one global row
 * another suite may change, so no test depends on their values: days are chosen from
 * what the days route answers, and capacity limits are set on this suite's own vendors'
 * day rows.
 */
describe('Place order (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let checkout: CheckoutSteps;
  let admin: TestUser;
  let owner: TestUser;
  let vendorId: string;
  let options: CatalogOptions;
  let productId: string;
  const zoneIds: string[] = [];
  const vendorIds: string[] = [];
  let keyCounter = 0;
  const pointsUserIds: string[] = [];
  let savedFeatures: unknown = {};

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
    const vendor = await vendors.approvedVendor('place-order-vendor');
    admin = vendor.admin;
    owner = vendor.owner;
    vendorId = vendor.vendorId;
    vendorIds.push(vendorId);
    options = await catalog.options(admin);
    productId = await catalog.published(owner, admin, options);
    const zone = await catalog.http
      .post('/v1/admin/coverage-zones')
      .set(...bearer(admin))
      .send({
        name: { ar: 'منطقة الطلب', en: 'Place order zone' },
        city: 'الرياض',
        polygon: ZONE,
      })
      .expect(201);
    zoneIds.push((zone.body as { id: string }).id);
    savedFeatures =
      (
        await prisma.operationsSettings.findFirst({
          where: { singleton: true },
          select: { features: true },
        })
      )?.features ?? {};
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    // An order restricts the deletion of its customer and its vendor; its lines and
    // history go with it (cascade).
    await prisma.$executeRaw`
      UPDATE "operations_settings" SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    // The ledger is insert-only in the application; a test removes its own rows.
    await prisma.pointsTransaction.deleteMany({
      where: { userId: { in: pointsUserIds } },
    });
    await prisma.pointsAccount.deleteMany({
      where: { userId: { in: pointsUserIds } },
    });
    await prisma.auditLog.deleteMany({
      where: { actorId: admin.userId, action: 'loyalty.points.adjusted' },
    });
    await prisma.order.deleteMany({ where: { vendorId: { in: vendorIds } } });
    await prisma.auditLog.deleteMany({
      where: { actorId: admin.userId, action: 'settings.ordering.paused' },
    });
    await prisma.auditLog.deleteMany({ where: { entityId: { in: zoneIds } } });
    await prisma.coverageZone.deleteMany({ where: { id: { in: zoneIds } } });
    await catalog.cleanUp();
    await vendors.cleanUp();
    await app.close();
  });

  function bearer(user: TestUser): [string, string] {
    return ['Authorization', `Bearer ${user.accessToken}`];
  }
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;
  const newKey = (): string => {
    keyCounter += 1;
    return `00000000-0000-4000-8000-${String(keyCounter).padStart(12, '0')}`;
  };
  // Keep this suite's deterministic keys; the HTTP step itself is shared.
  const place = (
    user: TestUser,
    key: string | null = newKey(),
    body: object = { paymentMethod: 'cod' },
  ): request.Test => checkout.place(user, key, body);

  /** A named customer whose cart has one line and a fulfilment chosen. */
  async function ready(
    label: string,
    method: 'delivery' | 'pickup' = 'delivery',
    which: 'first' | 'last' = 'first',
  ): Promise<{ user: TestUser; date: string }> {
    const user = await checkout.namedCustomer(label);
    await checkout.addToCart(user, productId, options, 1);
    const date = await checkout.chooseFulfilment(
      user,
      method,
      which,
      undefined,
      method === 'delivery' ? INSIDE : undefined,
    );
    return { user, date };
  }

  const cartOf = async (user: TestUser): Promise<CartBody> =>
    (
      await catalog.http
        .get('/v1/customer/cart')
        .set(...bearer(user))
        .expect(200)
    ).body as CartBody;

  const ordersOf = (user: TestUser) =>
    prisma.order.findMany({ where: { userId: user.userId } });

  const bookedOn = async (date: string): Promise<number> =>
    (
      await prisma.dayCapacity.findUnique({
        where: {
          vendorId_date: { vendorId, date: new Date(`${date}T00:00:00Z`) },
        },
      })
    )?.ordersBooked ?? 0;

  /** Nothing was kept: no order, the cart as it was. */
  async function expectNothingPlaced(user: TestUser, lines = 1): Promise<void> {
    expect(await ordersOf(user)).toEqual([]);
    expect((await cartOf(user)).lines).toHaveLength(lines);
  }

  describe('the happy path', () => {
    it('places a delivery order from the cart: snapshots, server money, history, capacity, the empty cart and the event', async () => {
      const { user, date } = await ready('po-delivery');
      const before = await cartOf(user);
      const bookedBefore = await bookedOn(date);
      const events: unknown[] = [];
      const emitter = app.get(EventEmitter2);
      const listener = (event: unknown) => events.push(event);
      emitter.on('orders.order.placed', listener);

      const res = await place(user, newKey(), {
        paymentMethod: 'cod',
        notes: 'اتصل قبل الوصول',
      }).expect(201);
      emitter.off('orders.order.placed', listener);

      const { order, payment } = res.body as PlacedOrderBody;
      expect(payment).toBeNull();
      expect(order).toMatchObject({
        status: 'new',
        fulfilment: 'delivery',
        fulfilmentDate: date,
        paymentMethod: 'cod',
        notes: 'اتصل قبل الوصول',
        pickupPoint: null,
        address: { label: 'البيت', city: 'الرياض' },
        window: { start: expect.any(String) as unknown },
        vendor: { id: vendorId },
        customer: { id: user.userId, name: 'عبدالله الحربي' },
        history: [{ from: null, to: 'new', actorType: 'customer' }],
      });
      expect(order.number).toMatch(/^JZ-\d{6}-\d{4,}$/);
      // The order's money is the cart's: the lines, the fee, and the VAT inside the total.
      expect(order.totalHalalas).toBe(before.totalHalalas);
      expect(order.totalHalalas).toBe(
        order.subtotalHalalas + order.deliveryFeeHalalas,
      );
      expect(order.vatHalalas).toBe(
        Math.floor((order.totalHalalas * 15 * 2 + 115) / (115 * 2)),
      );
      expect(order.items).toHaveLength(1);
      expect(order.items[0]).toMatchObject({
        productId,
        quantity: 1,
        unitPriceHalalas: before.lines[0]?.unitPriceHalalas,
        name: { ar: expect.any(String) as unknown, en: 'Naimi lamb' },
        packaging: 'trays',
      });
      expect(order.items[0]?.cutting?.name.en).toEqual(expect.any(String));
      expect(order.items[0]?.exclusions).toHaveLength(1);

      // Saved: the vendor's commission is copied, capacity taken, the cart empty.
      const saved = await prisma.order.findUniqueOrThrow({
        where: { id: order.id },
        include: { items: true, history: true },
      });
      const savedAddress = await prisma.customerAddress.findFirstOrThrow({
        where: { userId: user.userId },
      });
      const vendor = await prisma.vendor.findUniqueOrThrow({
        where: { id: vendorId },
      });
      expect(saved.commissionBasisPoints).toBe(vendor.commissionBasisPoints);
      expect(saved.customerPhone).toBe(user.phone);
      expect(saved.savedAddressId).toBe(savedAddress.id);
      expect(saved.items).toHaveLength(1);
      expect(saved.history).toHaveLength(1);
      expect(await bookedOn(date)).toBe(bookedBefore + 1);
      expect((await cartOf(user)).lines).toEqual([]);
      // Delivered after the commit.
      expect(events).toEqual([
        { orderId: order.id, vendorId, userId: user.userId },
      ]);
    });

    it('places a pickup order: the store’s pickup point, no address, no window, no fee', async () => {
      const { user } = await ready('po-pickup', 'pickup');

      const res = await place(user).expect(201);

      const { order } = res.body as PlacedOrderBody;
      expect(order).toMatchObject({
        status: 'new',
        fulfilment: 'pickup',
        address: null,
        window: null,
        deliveryFeeHalalas: 0,
      });
      expect(order.pickupPoint?.name.en).toEqual(expect.any(String));
      expect(order.totalHalalas).toBe(order.subtotalHalalas);
    });

    it('lists a placed order with its first line’s image, line names and count, and keeps the store logo', async () => {
      const logo = await vendors.uploadedFile(
        owner,
        'vendor',
        'vendor.logo',
        'png',
      );
      await catalog.http
        .patch('/v1/vendor/profile')
        .set(...bearer(owner))
        .send({ logoMediaId: logo })
        .expect(200);
      const { user } = await ready('po-list-row');
      const { order } = (await place(user).expect(201)).body as PlacedOrderBody;

      const saved = await prisma.order.findUniqueOrThrow({
        where: { id: order.id },
        include: { items: true },
      });

      const list = await catalog.http
        .get('/v1/customer/orders')
        .set(...bearer(user))
        .expect(200);

      const rows = (
        list.body as {
          items: {
            id: string;
            imageUrl: string | null;
            itemCount: number;
            itemNames: { ar: string; en: string }[];
          }[];
        }
      ).items;
      expect(rows).toEqual([
        expect.objectContaining({
          id: order.id,
          imageUrl: saved.items[0]?.imageUrl,
          itemCount: 1,
          itemNames: [order.items[0]?.name],
        }),
      ]);
      expect(rows[0]?.imageUrl).toEqual(expect.stringContaining('http'));
      // The logo is kept with the order: the row's fallback when a line has no image.
      expect(saved.vendorSnapshot).toMatchObject({
        logoUrl: expect.stringContaining(logo) as unknown,
      });
      await prisma.orderItem.updateMany({
        where: { orderId: order.id },
        data: { imageUrl: null },
      });
      const fallback = await catalog.http
        .get('/v1/customer/orders')
        .set(...bearer(user))
        .expect(200);
      expect(fallback.body).toMatchObject({
        items: [
          { id: order.id, imageUrl: expect.stringContaining(logo) as unknown },
        ],
      });
      // Orders predating the logo snapshot still deserialize and show a placeholder.
      await prisma.order.update({
        where: { id: order.id },
        data: {
          vendorSnapshot: {
            name: { ar: 'متجر', en: 'Store' },
            phone: null,
            location: null,
            city: null,
          },
        },
      });
      const legacy = await catalog.http
        .get('/v1/customer/orders')
        .set(...bearer(user))
        .expect(200);
      expect(legacy.body).toMatchObject({
        items: [
          {
            id: order.id,
            imageUrl: null,
            itemCount: 1,
            itemNames: [order.items[0]?.name],
          },
        ],
      });
    });

    it('leaves COD as new in review mode and auto-confirms it through the state machine in auto mode', async () => {
      const saved = await prisma.operationsSettings.findUniqueOrThrow({
        where: { singleton: true },
      });
      const emitter = app.get(EventEmitter2);
      const statusEvents: unknown[] = [];
      const listener = (event: unknown) => statusEvents.push(event);
      emitter.on('order.status.changed', listener);

      try {
        await prisma.operationsSettings.update({
          where: { singleton: true },
          data: { codConfirmation: 'review' },
        });
        const review = await ready('po-cod-review', 'pickup');
        const reviewResult = await place(review.user).expect(201);
        const reviewOrder = (reviewResult.body as PlacedOrderBody).order;
        expect(reviewOrder.status).toBe('new');
        expect(reviewOrder.history).toHaveLength(1);
        expect(statusEvents).toEqual([]);

        await prisma.operationsSettings.update({
          where: { singleton: true },
          data: { codConfirmation: 'auto' },
        });
        const automatic = await ready('po-cod-auto', 'pickup');
        const autoResult = await place(automatic.user).expect(201);
        const autoOrder = (autoResult.body as PlacedOrderBody).order;
        expect(autoOrder).toMatchObject({
          status: 'confirmed',
          history: [
            { from: null, to: 'new', actorType: 'customer' },
            { from: 'new', to: 'confirmed', actorType: 'system' },
          ],
        });
        expect(statusEvents).toMatchObject([
          {
            orderId: autoOrder.id,
            from: 'new',
            to: 'confirmed',
            actorType: 'system',
          },
        ]);
        const savedAuto = await prisma.order.findUniqueOrThrow({
          where: { id: autoOrder.id },
          include: {
            history: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
          },
        });
        expect(savedAuto.history).toHaveLength(2);
        expect(savedAuto.history[1]?.createdAt.getTime()).toBeGreaterThan(
          savedAuto.history[0]?.createdAt.getTime() ?? 0,
        );
        expect(savedAuto.updatedAt).toEqual(savedAuto.history[1]?.createdAt);
      } finally {
        emitter.off('order.status.changed', listener);
        await prisma.operationsSettings.update({
          where: { singleton: true },
          data: { codConfirmation: saved.codConfirmation },
        });
      }
    });

    it('rolls back placement, capacity, history, idempotency and both events if auto-confirmation fails', async () => {
      const { user, date } = await ready('po-auto-rollback', 'pickup');
      const saved = await prisma.operationsSettings.findUniqueOrThrow({
        where: { singleton: true },
      });
      const booked = await bookedOn(date);
      const key = newKey();
      const emitter = app.get(EventEmitter2);
      const events: unknown[] = [];
      const listener = (event: unknown) => events.push(event);
      emitter.on('orders.order.placed', listener);
      emitter.on('order.status.changed', listener);
      const transitions = app.get(TransitionOrderUseCase);
      const execute = transitions.execute.bind(transitions);
      const spy = jest
        .spyOn(transitions, 'execute')
        .mockImplementation(async (orderId, to, actor, note) => {
          await execute(orderId, to, actor, note);
          throw new Error('force rollback after auto-confirmation');
        });

      try {
        await prisma.operationsSettings.update({
          where: { singleton: true },
          data: { codConfirmation: 'auto' },
        });
        await place(user, key).expect(500);
      } finally {
        spy.mockRestore();
        emitter.off('orders.order.placed', listener);
        emitter.off('order.status.changed', listener);
        await prisma.operationsSettings.update({
          where: { singleton: true },
          data: { codConfirmation: saved.codConfirmation },
        });
      }

      expect(await ordersOf(user)).toEqual([]);
      expect((await cartOf(user)).lines).toHaveLength(1);
      expect(await bookedOn(date)).toBe(booked);
      expect(events).toEqual([]);

      // The same idempotency key remains available after the rolled-back transaction.
      await place(user, key).expect(201);
      expect(await ordersOf(user)).toHaveLength(1);
    });

    it('keeps the order as placed when the saved address changes afterwards', async () => {
      const { user } = await ready('po-snapshot');
      const res = await place(user).expect(201);
      const { order } = res.body as PlacedOrderBody;
      const [address] = await prisma.customerAddress.findMany({
        where: { userId: user.userId },
      });

      await prisma.customerAddress.update({
        where: { id: address?.id ?? '' },
        data: { label: 'تغيّر' },
      });

      const saved = await prisma.order.findUniqueOrThrow({
        where: { id: order.id },
      });
      expect(saved.addressSnapshot).toMatchObject({ label: 'البيت' });
    });

    it('reads an order only for its own customer: the real lookup filters by user', async () => {
      const { user } = await ready('po-lookup', 'pickup');
      const other = await checkout.namedCustomer('po-lookup-other');
      const res = await place(user).expect(201);
      const orderId = (res.body as PlacedOrderBody).order.id;
      const lookup = app.get(FindCustomerOrderUseCase);

      const own = await lookup.execute(user.userId, orderId);
      const foreign = await lookup.execute(other.userId, orderId).then(
        () => 'found',
        (error: unknown) => (error as { code?: string }).code,
      );

      expect(own.id).toBe(orderId);
      expect(foreign).toBe('NOT_FOUND');
    });

    it('gives each order of many placed at once its own number', async () => {
      const buyers: { user: TestUser }[] = [];
      for (const label of ['a', 'b', 'c', 'd']) {
        buyers.push(await ready(`po-numbers-${label}`, 'pickup'));
      }

      const responses = await Promise.all(
        buyers.map(({ user }) => place(user).expect(201)),
      );

      const numbers = responses.map(
        (res) => (res.body as PlacedOrderBody).order.number,
      );
      expect(new Set(numbers).size).toBe(numbers.length);
    });
  });

  describe('refusals place nothing', () => {
    it('needs the Idempotency-Key header to be a UUID, and a customer token', async () => {
      const { user } = await ready('po-header', 'pickup');

      const missing = await place(user, null).expect(400);
      const invalid = await place(user, 'not-a-uuid').expect(400);
      const unsigned = await catalog.http
        .post('/v1/customer/orders')
        .set('Idempotency-Key', newKey())
        .send({ paymentMethod: 'cod' })
        .expect(401);

      for (const res of [missing, invalid]) {
        expect(res.body).toMatchObject({
          code: 'VALIDATION_FAILED',
          details: [{ field: 'Idempotency-Key' }],
        });
      }
      expect(codeOf(unsigned.body)).toBe('UNAUTHORIZED');
      await expectNothingPlaced(user);
    });

    it('refuses an empty cart: CART_EMPTY', async () => {
      const user = await checkout.namedCustomer('po-empty');

      const res = await place(user).expect(409);

      expect(codeOf(res.body)).toBe('CART_EMPTY');
      expect(await ordersOf(user)).toEqual([]);
    });

    it('refuses a paused checkout: ORDERING_PAUSED', async () => {
      const { user } = await ready('po-paused');
      const saved = await prisma.operationsSettings.findUniqueOrThrow({
        where: { singleton: true },
      });

      try {
        await catalog.http
          .put('/v1/admin/settings/operations/pause')
          .set(...bearer(admin))
          .send({
            isPaused: true,
            messageAr: 'الطلبات متوقفة مؤقتًا',
            messageEn: 'Ordering is paused for now.',
          })
          .expect(200);
        const refused = await place(user).expect(409);

        expect(codeOf(refused.body)).toBe('ORDERING_PAUSED');
        expect(await ordersOf(user)).toEqual([]);
      } finally {
        await prisma.operationsSettings.update({
          where: { singleton: true },
          data: {
            isPaused: saved.isPaused,
            pauseMessageAr: saved.pauseMessageAr,
            pauseMessageEn: saved.pauseMessageEn,
          },
        });
      }
    });

    it('refuses a total below the minimum: MIN_ORDER_NOT_MET', async () => {
      const { user } = await ready('po-minimum', 'pickup');
      const cart = await cartOf(user);
      const saved = await prisma.operationsSettings.findUniqueOrThrow({
        where: { singleton: true },
      });

      try {
        await prisma.operationsSettings.update({
          where: { singleton: true },
          data: { minOrderHalalas: cart.totalHalalas + 1 },
        });
        const refused = await place(user).expect(409);

        expect(codeOf(refused.body)).toBe('MIN_ORDER_NOT_MET');
        await expectNothingPlaced(user);
      } finally {
        await prisma.operationsSettings.update({
          where: { singleton: true },
          data: { minOrderHalalas: saved.minOrderHalalas },
        });
      }
    });

    it('refuses a customer without a full name: PROFILE_INCOMPLETE, and succeeds once named', async () => {
      const user = await vendors.customer('po-unnamed');
      await checkout.addToCart(user, productId, options, 1);
      await checkout.chooseFulfilment(user, 'pickup');

      const refused = await place(user).expect(409);

      expect(codeOf(refused.body)).toBe('PROFILE_INCOMPLETE');
      await expectNothingPlaced(user);
      await catalog.http
        .patch('/v1/customer/profile')
        .set(...bearer(user))
        .send({ fullName: 'سارة' })
        .expect(200);
      await place(user).expect(201);
    });

    it.each(['pickup', 'delivery'] as const)(
      'refuses a disabled customer the same way for %s: ACCOUNT_DISABLED, nothing placed',
      async (method) => {
        const { user } = await ready(`po-disabled-${method}`, method);
        await prisma.user.update({
          where: { id: user.userId },
          data: { disabledAt: new Date() },
        });

        const res = await place(user).expect(403);

        expect(codeOf(res.body)).toBe('ACCOUNT_DISABLED');
        expect(await ordersOf(user)).toEqual([]);
      },
    );

    it('refuses a cart whose fulfilment was never chosen: FULFILMENT_REQUIRED', async () => {
      const user = await checkout.namedCustomer('po-no-fulfilment');
      await checkout.addToCart(user, productId, options, 1);

      const res = await place(user).expect(409);

      expect(codeOf(res.body)).toBe('FULFILMENT_REQUIRED');
      await expectNothingPlaced(user);
    });

    it('refuses a product switched off, naming the line: ITEM_UNAVAILABLE', async () => {
      const product = await catalog.published(owner, admin, options);
      const user = await checkout.namedCustomer('po-off');
      await checkout.addToCart(user, product, options, 1);
      await checkout.chooseFulfilment(user, 'pickup');
      const [line] = (await cartOf(user)).lines;
      await prisma.product.update({
        where: { id: product },
        data: { isAvailable: false },
      });

      const res = await place(user).expect(409);

      expect(res.body).toMatchObject({
        code: 'ITEM_UNAVAILABLE',
        details: { lineIds: [line?.id] },
      });
      await expectNothingPlaced(user);
    });

    it('refuses a product that is no longer published: ITEM_UNAVAILABLE', async () => {
      const product = await catalog.published(owner, admin, options);
      const user = await checkout.namedCustomer('po-unpublished');
      await checkout.addToCart(user, product, options, 1);
      await checkout.chooseFulfilment(user, 'pickup');
      await prisma.product.update({
        where: { id: product },
        data: { status: 'draft' },
      });

      const res = await place(user).expect(409);

      expect(codeOf(res.body)).toBe('ITEM_UNAVAILABLE');
      await expectNothingPlaced(user);
    });

    it('refuses a product of a suspended vendor: ITEM_UNAVAILABLE', async () => {
      const other = await vendors.approvedVendor('po-suspended-vendor');
      vendorIds.push(other.vendorId);
      const otherOptions = await catalog.options(other.admin);
      const product = await catalog.published(
        other.owner,
        other.admin,
        otherOptions,
      );
      const user = await checkout.namedCustomer('po-suspended');
      await checkout.addToCart(user, product, otherOptions, 1);
      await checkout.chooseFulfilment(user, 'pickup');
      await prisma.vendor.update({
        where: { id: other.vendorId },
        data: {
          status: 'suspended',
          suspendedAt: new Date(),
          suspensionReason: 'test',
        },
      });

      const res = await place(user).expect(409);

      expect(codeOf(res.body)).toBe('ITEM_UNAVAILABLE');
      await expectNothingPlaced(user);
    });

    it('refuses a cutting style and packaging an admin rule now forbids: ITEM_UNAVAILABLE', async () => {
      const user = await checkout.namedCustomer('po-incompatible');
      await checkout.addToCart(user, productId, options, 1);
      await checkout.chooseFulfilment(user, 'pickup');
      const rule = await prisma.cuttingPackagingIncompatibility.create({
        data: { cuttingStyleId: options.cuttingStyleId, packaging: 'trays' },
      });
      try {
        const res = await place(user).expect(409);

        expect(codeOf(res.body)).toBe('ITEM_UNAVAILABLE');
        await expectNothingPlaced(user);
      } finally {
        await prisma.cuttingPackagingIncompatibility.delete({
          where: { id: rule.id },
        });
      }
    });

    it('refuses a product that stopped allowing the method: FULFILMENT_NOT_SUPPORTED', async () => {
      const product = await catalog.published(owner, admin, options);
      const user = await checkout.namedCustomer('po-method');
      await checkout.addToCart(user, product, options, 1);
      await checkout.chooseFulfilment(
        user,
        'delivery',
        'first',
        undefined,
        INSIDE,
      );
      await prisma.product.update({
        where: { id: product },
        data: { fulfilment: 'pickup' },
      });

      const res = await place(user).expect(422);

      expect(codeOf(res.body)).toBe('FULFILMENT_NOT_SUPPORTED');
      await expectNothingPlaced(user);
    });

    it('refuses an address that left coverage after it was chosen: ADDRESS_NOT_COVERED, nothing reserved', async () => {
      const { user, date } = await ready('po-coverage');
      const [address] = await prisma.customerAddress.findMany({
        where: { userId: user.userId },
      });
      await catalog.http
        .patch(`/v1/customer/addresses/${address?.id}`)
        .set(...bearer(user))
        .send({ location: OUTSIDE })
        .expect(200);
      const booked = await bookedOn(date);

      const res = await place(user).expect(422);

      expect(codeOf(res.body)).toBe('ADDRESS_NOT_COVERED');
      await expectNothingPlaced(user);
      expect(await bookedOn(date)).toBe(booked);
    });

    it('refuses a deleted address: FULFILMENT_REQUIRED', async () => {
      const { user } = await ready('po-address-gone');
      await prisma.customerAddress.deleteMany({
        where: { userId: user.userId },
      });

      const res = await place(user).expect(409);

      expect(codeOf(res.body)).toBe('FULFILMENT_REQUIRED');
      await expectNothingPlaced(user);
    });

    it('refuses a day that is full by the time of placing: DAY_FULL, nothing persisted', async () => {
      const { user, date } = await ready('po-full', 'pickup', 'last');
      await prisma.dayCapacity.upsert({
        where: {
          vendorId_date: { vendorId, date: new Date(`${date}T00:00:00Z`) },
        },
        create: {
          vendorId,
          date: new Date(`${date}T00:00:00Z`),
          ordersLimit: 1,
          ordersBooked: 1,
        },
        update: { ordersLimit: 1, ordersBooked: 1 },
      });

      const res = await place(user).expect(409);

      expect(codeOf(res.body)).toBe('DAY_FULL');
      await expectNothingPlaced(user);
      expect(await bookedOn(date)).toBe(1);
    });

    it('refuses a day that can no longer be chosen: DAY_NOT_AVAILABLE', async () => {
      const { user } = await ready('po-past', 'pickup');
      await prisma.cart.update({
        where: { userId: user.userId },
        data: { fulfilmentDate: new Date('2020-01-01T00:00:00Z') },
      });

      const res = await place(user).expect(409);

      expect(res.body).toMatchObject({
        code: 'DAY_NOT_AVAILABLE',
        details: { reason: 'PAST_CUTOFF' },
      });
      await expectNothingPlaced(user);
    });

    it.each(['mada', 'card', 'applepay', 'wallet'])(
      'refuses %s: PAYMENT_METHOD_NOT_AVAILABLE, and an unknown method is invalid',
      async (method) => {
        const { user } = await ready(`po-pay-${method}`, 'pickup');

        const res = await place(user, newKey(), {
          paymentMethod: method,
        }).expect(422);
        const unknown = await place(user, newKey(), {
          paymentMethod: 'cash',
        }).expect(400);

        expect(res.body).toMatchObject({
          code: 'PAYMENT_METHOD_NOT_AVAILABLE',
          details: { method },
        });
        expect(codeOf(unknown.body)).toBe('VALIDATION_FAILED');
        await expectNothingPlaced(user);
      },
    );

    it('refuses a wallet part while the wallet is off: FEATURE_DISABLED (QA-8)', async () => {
      const { user } = await ready('po-wallet', 'pickup');

      const res = await place(user, newKey(), {
        paymentMethod: 'cod',
        walletAmountHalalas: 100,
      }).expect(404);

      expect(res.body).toMatchObject({
        code: 'FEATURE_DISABLED',
        details: { feature: 'wallet' },
      });
      await expectNothingPlaced(user);
    });
  });

  describe('loyalty points (LOY-API-1)', () => {
    const setLoyaltyFlag = (on: boolean) => prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = jsonb_set("features", '{loyalty}', ${on ? 'true' : 'false'}::jsonb)
      WHERE "singleton"`;

    /** A ready pickup customer holding `points` points, credited by the admin. */
    async function withPoints(label: string, points: number) {
      const { user } = await ready(label, 'pickup');
      pointsUserIds.push(user.userId);
      await catalog.http
        .post(`/v1/admin/customers/${user.userId}/points/adjustments`)
        .set(...bearer(admin))
        .set('Idempotency-Key', newKey())
        .send({ type: 'credit', points, reason: 'اختبار' })
        .expect(201);
      return user;
    }

    const balanceOf = async (user: TestUser) =>
      (
        await prisma.pointsAccount.findUnique({
          where: { userId: user.userId },
        })
      )?.balancePoints;

    beforeAll(() => setLoyaltyFlag(true));

    it('takes the points off the items, records them against the order, and charges the rest', async () => {
      const user = await withPoints('po-points', 2_000);

      const res = await place(user, newKey(), {
        paymentMethod: 'cod',
        pointsToRedeem: 600,
      }).expect(201);

      const { order } = res.body as PlacedOrderBody & {
        order: { pointsDiscountHalalas: number };
      };
      expect(order.pointsDiscountHalalas).toBe(600);
      expect(order.totalHalalas).toBe(order.subtotalHalalas - 600);
      expect(await balanceOf(user)).toBe(1_400);
      expect(
        await prisma.pointsTransaction.findMany({
          where: { userId: user.userId, type: 'redeem' },
        }),
      ).toMatchObject([
        {
          points: -600,
          balanceAfterPoints: 1_400,
          orderId: order.id,
          idempotencyKey: `redeem:${order.id}`,
        },
      ]);
      const history = await catalog.http
        .get('/v1/customer/points/transactions')
        .set(...bearer(user))
        .expect(200);
      expect(
        (history.body as { items: Record<string, unknown>[] }).items,
      ).toMatchObject([
        {
          type: 'redeem',
          orderId: order.id,
          orderNumber: order.number,
          orderAmountHalalas: order.totalHalalas,
        },
        { type: 'admin_credit', orderNumber: null, orderAmountHalalas: null },
      ]);
    });

    it('refuses points below the minimum or beyond the balance, and places nothing', async () => {
      const user = await withPoints('po-points-range', 700);

      const low = await place(user, newKey(), {
        paymentMethod: 'cod',
        pointsToRedeem: 499,
      }).expect(422);
      expect(low.body).toMatchObject({
        code: 'POINTS_REDEMPTION_OUT_OF_RANGE',
        details: { minimumPoints: 500 },
      });
      const over = await place(user, newKey(), {
        paymentMethod: 'cod',
        pointsToRedeem: 701,
      }).expect(409);
      expect(over.body).toMatchObject({
        code: 'POINTS_INSUFFICIENT',
        details: { balancePoints: 700 },
      });
      await expectNothingPlaced(user);
      expect(await balanceOf(user)).toBe(700);
    });

    it('refuses points while the loyalty flag is off: FEATURE_DISABLED', async () => {
      const user = await withPoints('po-points-off', 1_000);
      await setLoyaltyFlag(false);
      try {
        const res = await place(user, newKey(), {
          paymentMethod: 'cod',
          pointsToRedeem: 600,
        }).expect(404);
        expect(res.body).toMatchObject({
          code: 'FEATURE_DISABLED',
          details: { feature: 'loyalty' },
        });
        await expectNothingPlaced(user);
      } finally {
        await setLoyaltyFlag(true);
      }
    });
  });

  describe('prices come from the server', () => {
    it('refuses a price that moved after the line was added, then orders at the new server price once accepted', async () => {
      const product = await catalog.published(owner, admin, options);
      const user = await checkout.namedCustomer('po-price');
      await checkout.addToCart(user, product, options, 2);
      await checkout.chooseFulfilment(user, 'pickup');
      const [before] = (await cartOf(user)).lines;
      const oldPrice = before?.unitPriceHalalas ?? 0;
      const size = await prisma.productSize.findFirstOrThrow({
        where: { productId: product },
      });
      await prisma.$transaction([
        prisma.productSize.update({
          where: { id: size.id },
          data: { priceHalalas: size.priceHalalas + 5_000 },
        }),
        prisma.product.update({
          where: { id: product },
          data: { minPriceHalalas: size.priceHalalas + 5_000 },
        }),
      ]);

      const refused = await place(user).expect(409);

      expect(refused.body).toMatchObject({
        code: 'PRICE_CHANGED',
        details: { lineIds: [before?.id] },
      });
      await expectNothingPlaced(user);
      // The customer accepts the new price (PATCH the line with the same quantity).
      await catalog.http
        .patch(`/v1/customer/cart/items/${before?.id}`)
        .set(...bearer(user))
        .send({ quantity: 2 })
        .expect(200);
      const accepted = await cartOf(user);

      const res = await place(user).expect(201);

      const { order } = res.body as PlacedOrderBody;
      expect(order.items[0]?.unitPriceHalalas).toBe(oldPrice + 5_000);
      expect(order.items[0]?.totalHalalas).toBe((oldPrice + 5_000) * 2);
      expect(order.totalHalalas).toBe(accepted.totalHalalas);
    });
  });

  describe('idempotency', () => {
    it('answers the first order again for the same key and body: one order, one place taken', async () => {
      const { user, date } = await ready('po-replay', 'pickup');
      const key = newKey();
      const booked = await bookedOn(date);

      const first = await place(user, key).expect(201);
      const again = await place(user, key).expect(201);

      expect((again.body as PlacedOrderBody).order.id).toBe(
        (first.body as PlacedOrderBody).order.id,
      );
      expect((again.body as PlacedOrderBody).order.number).toBe(
        (first.body as PlacedOrderBody).order.number,
      );
      expect(await ordersOf(user)).toHaveLength(1);
      expect(await bookedOn(date)).toBe(booked + 1);
    });

    it('refuses the same key with another body: IDEMPOTENCY_KEY_REUSED, the first order kept', async () => {
      const { user } = await ready('po-reused', 'pickup');
      const key = newKey();
      const first = await place(user, key).expect(201);

      const reused = await place(user, key, {
        paymentMethod: 'cod',
        notes: 'مختلف',
      }).expect(422);

      expect(codeOf(reused.body)).toBe('IDEMPOTENCY_KEY_REUSED');
      const orders = await ordersOf(user);
      expect(orders.map((order) => order.id)).toEqual([
        (first.body as PlacedOrderBody).order.id,
      ]);
    });

    it('treats the same body written in another order of keys as the same request', async () => {
      const { user } = await ready('po-key-order', 'pickup');
      const key = newKey();
      await place(user, key, { notes: 'x', paymentMethod: 'cod' }).expect(201);

      await place(user, key, { paymentMethod: 'cod', notes: 'x' }).expect(201);

      expect(await ordersOf(user)).toHaveLength(1);
    });

    it('makes one order of two requests with the same key at once', async () => {
      const { user, date } = await ready('po-same-key', 'pickup');
      const key = newKey();
      const booked = await bookedOn(date);

      const [a, b] = await Promise.all([place(user, key), place(user, key)]);

      expect([a.status, b.status]).toEqual([201, 201]);
      expect((a.body as PlacedOrderBody).order.id).toBe(
        (b.body as PlacedOrderBody).order.id,
      );
      expect(await ordersOf(user)).toHaveLength(1);
      expect(await bookedOn(date)).toBe(booked + 1);
    });

    it('keeps no key for a refusal: the same key works once the cart is fixed', async () => {
      const user = await checkout.namedCustomer('po-refusal-key');
      await checkout.addToCart(user, productId, options, 1);
      const key = newKey();

      await place(user, key).expect(409);
      await checkout.chooseFulfilment(user, 'pickup');

      await place(user, key).expect(201);
    });
  });

  describe('concurrency', () => {
    it('gives the last place of a day to one of two orders at once; the other is DAY_FULL', async () => {
      const first = await ready('po-race-a', 'pickup', 'last');
      const second = await ready('po-race-b', 'pickup', 'last');
      expect(second.date).toBe(first.date);
      const date = first.date;
      await prisma.dayCapacity.upsert({
        where: {
          vendorId_date: { vendorId, date: new Date(`${date}T00:00:00Z`) },
        },
        create: {
          vendorId,
          date: new Date(`${date}T00:00:00Z`),
          ordersLimit: 1,
          ordersBooked: 0,
        },
        update: { ordersLimit: 1, ordersBooked: 0 },
      });

      const results = await Promise.all([
        place(first.user),
        place(second.user),
      ]);

      expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
      const refused = results.find((res) => res.status === 409);
      expect(codeOf(refused?.body)).toBe('DAY_FULL');
      expect(await bookedOn(date)).toBe(1);
      const orders = [
        ...(await ordersOf(first.user)),
        ...(await ordersOf(second.user)),
      ];
      expect(orders).toHaveLength(1);
    });

    it('makes one order when the same cart is placed twice at once with different keys', async () => {
      const { user, date } = await ready('po-cart-lock', 'pickup');
      const cart = await prisma.cart.findUniqueOrThrow({
        where: { userId: user.userId },
      });
      const booked = await bookedOn(date);
      // Hold the cart's row so both requests are at its lock before either goes on.
      const held = await holdRowLock(prisma, 'carts', cart.id);
      let settled = 0;
      const track = (call: request.Test) =>
        Promise.resolve(call).finally(() => {
          settled += 1;
        });
      try {
        const calls = [track(place(user)), track(place(user))];
        await held.waitForWaiters(2, () => settled > 0);
        await held.release();
        const results = await Promise.all(calls);

        expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
        expect(codeOf(results.find((res) => res.status === 409)?.body)).toBe(
          'CART_EMPTY',
        );
      } finally {
        await held.release().catch(() => undefined);
      }
      expect(await ordersOf(user)).toHaveLength(1);
      expect(await bookedOn(date)).toBe(booked + 1);
    });
  });
});
