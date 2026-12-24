import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type request from 'supertest';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import type { FixedClock } from '@common/time/fixed-clock.fake';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { PrismaService } from '@infra/database/prisma.service';
import {
  FAKE_PAYMENT_SESSIONS,
  FakePaymentProvider,
} from '@integrations/payments/testing';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CreatePlatformVendorUseCase } from '@modules/vendors';
import { CatalogJourney, type CatalogOptions } from './catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './checkout-steps';
import { createHttpApp } from './create-http-app';
import { VendorJourney, type TestUser } from './vendor-journey';

/** The Eid season's tables, parents first. */
const SEASON_TABLES = [
  'adha_seasons',
  'adha_days',
  'adha_slots',
  'adha_slot_bookings',
] as const;

/** A delivery point. */
export type Point = Readonly<{ latitude: number; longitude: number }>;

/** A zone made for one test, and a point inside it. */
export type TestZone = Readonly<{ id: string; inside: Point }>;

/** A kitchen as its row holds it. */
export type TestKitchen = Readonly<{
  id: string;
  nameAr: string;
  nameEn: string;
  phone: string | null;
  latitude: number;
  longitude: number;
  address: string;
}>;

/** What placing a cooking order answers. */
export type PlacedCookingOrder = Readonly<{
  customer: TestUser;
  order: PlacedOrderBody['order'] & Record<string, unknown>;
  payment: { id: string; amountHalalas: number } | null;
  body: unknown;
}>;

/** The settings row fields a cooking suite may write, restored by `close`. */
type SavedSettings = Pick<
  Prisma.OperationsSettingsUpdateInput,
  | 'features'
  | 'cutoffs'
  | 'codEnabled'
  | 'codMaxOrderHalalas'
  | 'codAllowedOrderTypes'
  | 'minOrderHalalas'
  | 'isPaused'
  | 'deliveryFeeHalalas'
  | 'defaultOrdersPerDay'
  | 'bookingHorizonDays'
  | 'closedDays'
>;

/**
 * The steps of the cooking e2e suites (KIT-API-2, contract kitchens.md §3, §5.5–§5.8),
 * against the real application with the fake sms, storage and payment providers:
 * Jazlah's store (the platform vendor) selling a `cooked` dish or a product with a cook
 * option, made through the admin routes; dishes and kitchens written straight to their
 * tables (their admin routes have their own suites), each kitchen in zones this run
 * draws far from every other suite's points (longitude 62 and up, one band of latitude
 * per suite); kitchen and Jazlah-vendor users signed in; cooking orders placed by
 * delivery through checkout, paid by cash (accepted by the admin) or by card (captured
 * through the fake). With a `clock` the app runs on it (`CLOCK`); `adhaSeason` saves an
 * Eid season through the admin routes after setting the existing one aside, which `close`
 * puts back. `start` writes the settings row (the `kitchens` flag and the rest
 * in `SavedSettings`), so a suite using it runs in the serial phase; `close` restores the
 * row and Jazlah's day capacities and deletes every row the run made, children first.
 */
export class CookingJourney {
  vendors!: VendorJourney;
  catalog!: CatalogJourney;
  checkout!: CheckoutSteps;
  prisma!: PrismaService;
  admin!: TestUser;
  options!: CatalogOptions;
  platformVendorId!: string;
  readonly run = randomUUID().slice(0, 8);
  private image!: string;
  private saved: SavedSettings | undefined;
  private capacities: { date: Date; ordersBooked: number }[] = [];
  private readonly zoneIds: string[] = [];
  private readonly kitchenIds: string[] = [];
  private readonly dishIds: string[] = [];
  private readonly customerIds: string[] = [];
  private zones = 0;
  private names = 0;
  private savedSeason: Record<string, unknown[]> | undefined;

  private constructor(
    readonly app: INestApplication<App>,
    /** The latitude band of the suite's zones, apart from the other cooking suites. */
    private readonly latitude: number,
    readonly fake: FakePaymentProvider,
  ) {}

  /** The app, the admin, Jazlah's store and the settings a cooking order needs, flag on. */
  static async start(
    latitude: number,
    clock?: FixedClock,
  ): Promise<CookingJourney> {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    const fake = new FakePaymentProvider();
    const config: PaymentsConfig = {
      activeProvider: 'fake',
      deploymentEnv: 'development',
      publicBaseUrl: 'http://localhost',
    };
    const app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        { provide: FAKE_PAYMENT_SESSIONS, useValue: fake },
        { provide: paymentsConfig.KEY, useValue: config },
        ...(clock === undefined ? [] : [{ provide: CLOCK, useValue: clock }]),
      ],
    });
    await app.listen(0, '127.0.0.1');
    config.publicBaseUrl = await app.getUrl();
    const journey = new CookingJourney(app, latitude, fake);
    journey.prisma = app.get(PrismaService);
    journey.vendors = new VendorJourney(app, sms, storage);
    journey.catalog = new CatalogJourney(app, journey.vendors);
    journey.checkout = new CheckoutSteps(journey.vendors, journey.catalog);
    const platform = await app
      .get(CreatePlatformVendorUseCase, { strict: false })
      .execute();
    journey.platformVendorId = platform.vendor.id;
    journey.capacities = await journey.prisma.dayCapacity.findMany({
      where: { vendorId: journey.platformVendorId },
      select: { date: true, ordersBooked: true },
    });
    const row = await journey.prisma.operationsSettings.findFirstOrThrow({
      where: { singleton: true },
    });
    journey.saved = {
      features: row.features as Prisma.InputJsonValue,
      cutoffs: row.cutoffs as Prisma.InputJsonValue,
      codEnabled: row.codEnabled,
      codMaxOrderHalalas: row.codMaxOrderHalalas,
      codAllowedOrderTypes: row.codAllowedOrderTypes,
      minOrderHalalas: row.minOrderHalalas,
      isPaused: row.isPaused,
      deliveryFeeHalalas: row.deliveryFeeHalalas,
      defaultOrdersPerDay: row.defaultOrdersPerDay,
      bookingHorizonDays: row.bookingHorizonDays,
      closedDays: row.closedDays as Prisma.InputJsonValue,
    };
    // The cooked cut-off without a time and one lead day: the first day is always tomorrow.
    await journey.prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        cutoffs: {
          ...(row.cutoffs as Record<string, Prisma.InputJsonValue>),
          cooked: { time: null, leadDays: 1 },
        },
        codEnabled: true,
        codMaxOrderHalalas: null,
        codAllowedOrderTypes: ['ready_meat', 'cooked'],
        minOrderHalalas: 0,
        isPaused: false,
        deliveryFeeHalalas: 0,
        defaultOrdersPerDay: 500,
      },
    });
    await journey.setFlags({ kitchens: true, cancellation: true });
    journey.admin = await journey.vendors.admin();
    journey.options = await journey.catalog.options(journey.admin);
    journey.image = await journey.catalog.image(journey.admin, 'admin');
    return journey;
  }

  get http(): ReturnType<typeof request> {
    return this.catalog.http;
  }

  /** The Authorization header of `user`. */
  bearer(user: TestUser): [string, string] {
    return ['Authorization', `Bearer ${user.accessToken}`];
  }

  /** Sets feature flags on the settings row (restored by `close`). */
  async setFlags(flags: Record<string, boolean>): Promise<void> {
    await this.prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = "features" || ${JSON.stringify(flags)}::jsonb
      WHERE "singleton"`;
  }

  /** Writes other settings fields (restored by `close`). */
  async settings(data: SavedSettings): Promise<void> {
    await this.prisma.operationsSettings.update({
      where: { singleton: true },
      data,
    });
  }

  /** A new active zone, a 0.2° square of its own, and its centre. */
  async zone(): Promise<TestZone> {
    const west = 62 + this.zones * 0.3;
    const south = this.latitude;
    this.zones += 1;
    const res = await this.http
      .post('/v1/admin/coverage-zones')
      .set(...this.bearer(this.admin))
      .send({
        name: {
          ar: `منطقة طبخ ${this.run} ${this.zones}`,
          en: `Cooking zone ${this.run} ${this.zones}`,
        },
        city: 'الرياض',
        polygon: {
          type: 'Polygon',
          coordinates: [
            [
              [west, south],
              [west + 0.2, south],
              [west + 0.2, south + 0.2],
              [west, south + 0.2],
              [west, south],
            ],
          ],
        },
      })
      .expect(201);
    const id = (res.body as { id: string }).id;
    this.zoneIds.push(id);
    return { id, inside: { latitude: south + 0.1, longitude: west + 0.1 } };
  }

  /** An active dish. */
  async dish(servesPeople = 4, costHalalas = 9_000): Promise<string> {
    this.names += 1;
    const dish = await this.prisma.dish.create({
      data: {
        nameAr: `طبق ${this.run} ${this.names}`,
        nameEn: `Dish ${this.run} ${this.names}`,
        servesPeople,
        costHalalas,
      },
    });
    this.dishIds.push(dish.id);
    return dish.id;
  }

  /** A kitchen at `at` serving `zoneIds` and cooking `dishIds`. */
  async kitchen(spec: {
    at: Point;
    capacity: number;
    zoneIds: string[];
    dishIds: string[];
    status?: 'active' | 'paused';
  }): Promise<TestKitchen> {
    this.names += 1;
    const kitchen = await this.prisma.kitchen.create({
      data: {
        nameAr: `مطبخ ${this.run} ${this.names}`,
        nameEn: `Kitchen ${this.run} ${this.names}`,
        city: 'الرياض',
        address: `طريق الملك فهد ${this.names}`,
        latitude: spec.at.latitude,
        longitude: spec.at.longitude,
        phone: '+966551234567',
        dailyCapacity: spec.capacity,
        status: spec.status ?? 'active',
        zones: { create: spec.zoneIds.map((zoneId) => ({ zoneId })) },
        dishes: { create: spec.dishIds.map((dishId) => ({ dishId })) },
      },
    });
    this.kitchenIds.push(kitchen.id);
    return kitchen;
  }

  /** A user of `kitchenId`, signed in to the kitchen panel. */
  async kitchenUser(kitchenId: string): Promise<TestUser> {
    const phone = this.vendors.phone('cooking-kitchen');
    const user = await this.prisma.user.create({ data: { phone } });
    await this.prisma.userAccess.create({
      data: { userId: user.id, audience: 'kitchen', kitchenId, name: 'سالم' },
    });
    return this.vendors.signIn(phone, 'kitchen');
  }

  /** A user of Jazlah's store, signed in to the vendor panel. */
  async platformVendorUser(): Promise<TestUser> {
    const phone = this.vendors.phone('cooking-jazlah');
    const user = await this.prisma.user.create({ data: { phone } });
    await this.prisma.userAccess.create({
      data: {
        userId: user.id,
        audience: 'vendor',
        organisationId: this.platformVendorId,
      },
    });
    return this.vendors.signIn(phone, 'vendor');
  }

  /** A published Jazlah product, delivery only, no cutting or packaging extra. */
  async product(
    sizeHalalas: number,
    overrides: Record<string, unknown> = {},
  ): Promise<string> {
    const created = await this.http
      .post('/v1/admin/products')
      .set(...this.bearer(this.admin))
      .send(
        this.catalog.body(this.options, [this.image], {
          sizes: [{ approxWeightGrams: 2_000, priceHalalas: sizeHalalas }],
          cuttings: [
            {
              cuttingStyleId: this.options.cuttingStyleId,
              extraPriceHalalas: 0,
            },
          ],
          packagings: [{ packaging: 'trays', extraPriceHalalas: 0 }],
          fulfilment: 'delivery',
          ...overrides,
        }),
      )
      .expect(201);
    const id = (created.body as { id: string }).id;
    this.catalog.rememberProduct(id);
    await this.http
      .post(`/v1/admin/products/${id}/publish`)
      .set(...this.bearer(this.admin))
      .expect(200);
    return id;
  }

  /** A published `cooked` dish product of `dishId`. */
  cookedProduct(dishId: string, sizeHalalas: number): Promise<string> {
    return this.product(sizeHalalas, { orderType: 'cooked', dishId });
  }

  /** A published ready-meat product «اطبخها لي» with `dishId` at `extraHalalas` a unit. */
  async cookOptionProduct(
    dishId: string,
    sizeHalalas: number,
    extraHalalas: number,
  ): Promise<string> {
    const id = await this.product(sizeHalalas);
    await this.http
      .put(`/v1/admin/products/${id}/cooking`)
      .set(...this.bearer(this.admin))
      .send({ cookOptions: [{ dishId, extraPriceHalalas: extraHalalas }] })
      .expect(200);
    return id;
  }

  /** A named customer remembered for clean-up, with optional wallet and points credit. */
  async customer(
    label: string,
    credit: { walletHalalas?: number; points?: number } = {},
  ): Promise<TestUser> {
    const customer = await this.checkout.namedCustomer(label);
    this.customerIds.push(customer.userId);
    if (credit.walletHalalas !== undefined) {
      await this.http
        .post(`/v1/admin/customers/${customer.userId}/wallet/adjustments`)
        .set(...this.bearer(this.admin))
        .set('Idempotency-Key', randomUUID())
        .send({
          type: 'credit',
          amountHalalas: credit.walletHalalas,
          reason: 'رصيد تجربة',
        })
        .expect(201);
    }
    if (credit.points !== undefined) {
      await this.http
        .post(`/v1/admin/customers/${customer.userId}/points/adjustments`)
        .set(...this.bearer(this.admin))
        .set('Idempotency-Key', randomUUID())
        .send({ type: 'credit', points: credit.points, reason: 'نقاط تجربة' })
        .expect(201);
    }
    return customer;
  }

  /** Puts `quantity` of the product (cooked as `cookDishId`) in the cart, delivered to `at`. */
  async cart(
    customer: TestUser,
    productId: string,
    quantity: number,
    at: Point,
    cookDishId?: string,
  ): Promise<string> {
    const product = await this.http
      .get(`/v1/public/products/${productId}`)
      .expect(200);
    const sizeId = (product.body as { sizes: { id: string }[] }).sizes[0]?.id;
    await this.http
      .post('/v1/customer/cart/items')
      .set(...this.bearer(customer))
      .send({
        productId,
        sizeId,
        cuttingStyleId: this.options.cuttingStyleId,
        packaging: 'trays',
        exclusionItemIds: [this.options.exclusionItemId],
        quantity,
        ...(cookDishId === undefined ? {} : { cookDishId }),
      })
      .expect(200);
    return this.checkout.chooseFulfilment(
      customer,
      'delivery',
      'first',
      undefined,
      at,
    );
  }

  /** Places a cooking order delivered to `at` on the first open day: cash by default. */
  async place(spec: {
    label: string;
    productId: string;
    quantity: number;
    at: Point;
    cookDishId?: string;
    body?: Record<string, unknown>;
    credit?: { walletHalalas?: number; points?: number };
  }): Promise<PlacedCookingOrder> {
    const customer = await this.customer(spec.label, spec.credit);
    await this.cart(
      customer,
      spec.productId,
      spec.quantity,
      spec.at,
      spec.cookDishId,
    );
    const res = await this.checkout
      .place(customer, randomUUID(), spec.body ?? { paymentMethod: 'cod' })
      .expect(201);
    const body = res.body as {
      order: PlacedCookingOrder['order'];
      payment: PlacedCookingOrder['payment'];
    };
    return { customer, order: body.order, payment: body.payment, body };
  }

  /** Confirms a cash order as the admin does (`accept`); returns the answer. */
  accept(orderId: string): request.Test {
    return this.http
      .post(`/v1/admin/orders/${orderId}/accept`)
      .set(...this.bearer(this.admin));
  }

  /** A cash order placed and confirmed by the admin. */
  async confirmed(spec: Parameters<CookingJourney['place']>[0]) {
    const placed = await this.place(spec);
    await this.accept(placed.order.id).expect(200);
    return placed;
  }

  /** Captures a card payment through the fake's webhook. */
  async capture(paymentId: string): Promise<void> {
    const captured = this.fake.resolve(paymentId, 'captured');
    if (captured === null) throw new Error('Missing fake session');
    await this.http
      .post('/v1/webhooks/payments/fake')
      .set('Content-Type', 'application/json')
      .set(
        'x-fake-payment-signature',
        captured.headers['x-fake-payment-signature'],
      )
      .send(captured.rawBody.toString('utf8'))
      .expect(200);
  }

  /** The order's cooking job row, or null. */
  job(orderId: string) {
    return this.prisma.cookingJob.findUnique({
      where: { orderId },
      include: { items: true },
    });
  }

  /** The order's cooking job id; fails when there is none. */
  async jobId(orderId: string): Promise<string> {
    const job = await this.job(orderId);
    if (job === null) throw new Error(`No cooking job for ${orderId}`);
    return job.id;
  }

  /** The dishes booked at a kitchen on a Riyadh day (`yyyy-MM-dd`); 0 without a row. */
  async load(kitchenId: string, date: string): Promise<number> {
    const row = await this.prisma.kitchenDayLoad.findUnique({
      where: {
        kitchenId_date: { kitchenId, date: new Date(`${date}T00:00:00Z`) },
      },
    });
    return row?.booked ?? 0;
  }

  /** Sets a kitchen's load on a day, as other orders would have booked it. */
  async book(kitchenId: string, date: string, booked: number): Promise<void> {
    const day = new Date(`${date}T00:00:00Z`);
    await this.prisma.kitchenDayLoad.upsert({
      where: { kitchenId_date: { kitchenId, date: day } },
      create: { kitchenId, date: day, booked },
      update: { booked },
    });
  }

  /** `dueAt` of a job due on `date`: that day at the delivery window start, Riyadh time. */
  async dueAt(date: string): Promise<string> {
    const row = await this.prisma.operationsSettings.findFirstOrThrow({
      where: { singleton: true },
      select: { deliveryWindowStart: true },
    });
    return new Date(
      `${date}T${row.deliveryWindowStart}:00+03:00`,
    ).toISOString();
  }

  /**
   * Sets the existing Eid season aside (restored by `close`), saves `body` through
   * `PUT /v1/admin/adha-season`, activates it, and returns the saved season.
   */
  async adhaSeason(body: Record<string, unknown>): Promise<unknown> {
    if (this.savedSeason === undefined) {
      this.savedSeason = {};
      for (const table of SEASON_TABLES)
        this.savedSeason[table] = (
          await this.prisma.$queryRawUnsafe<{ row: unknown }[]>(
            `SELECT to_jsonb(t) AS row FROM "${table}" t`,
          )
        ).map(({ row }) => row);
      await this.removeSeason();
    }
    const saved = await this.http
      .put('/v1/admin/adha-season')
      .set(...this.bearer(this.admin))
      .send(body)
      .expect(200);
    await this.http
      .post('/v1/admin/adha-season/activate')
      .set(...this.bearer(this.admin))
      .expect(200);
    return saved.body;
  }

  private async removeSeason(): Promise<void> {
    for (const table of [...SEASON_TABLES].reverse())
      await this.prisma.$executeRawUnsafe(`DELETE FROM "${table}"`);
  }

  /** Restores the settings and capacities, then deletes the run's rows, children first. */
  async close(): Promise<void> {
    try {
      if (this.saved !== undefined) {
        await this.prisma.operationsSettings.update({
          where: { singleton: true },
          data: this.saved,
        });
      }
      const prisma = this.prisma;
      const orders = await prisma.order.findMany({
        where: { userId: { in: this.customerIds } },
        select: { id: true },
      });
      const orderIds = orders.map((order) => order.id);
      // Their outbox rows too: a later suite's feed reads only the oldest 100 pending ones.
      for (const id of orderIds) {
        await prisma.outboxEvent.deleteMany({
          where: { payload: { path: ['orderId'], equals: id } },
        });
      }
      const jobs = await prisma.cookingJob.findMany({
        where: { orderId: { in: orderIds } },
        select: { id: true },
      });
      const shipments = await prisma.shipment.findMany({
        where: { orderId: { in: orderIds } },
        select: { id: true },
      });
      const payment = { orderId: { in: orderIds } };
      await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
      await prisma.orderRefund.deleteMany({ where: payment });
      await prisma.paymentEvent.deleteMany({ where: { payment } });
      await prisma.payment.deleteMany({ where: payment });
      await prisma.shipment.deleteMany({ where: payment });
      await prisma.walletTransaction.deleteMany({
        where: { wallet: { userId: { in: this.customerIds } } },
      });
      await prisma.wallet.deleteMany({
        where: { userId: { in: this.customerIds } },
      });
      await prisma.pointsTransaction.deleteMany({
        where: { userId: { in: this.customerIds } },
      });
      await prisma.pointsAccount.deleteMany({
        where: { userId: { in: this.customerIds } },
      });
      await prisma.auditLog.deleteMany({
        where: {
          entityId: {
            in: [
              ...orderIds,
              ...jobs.map((job) => job.id),
              ...shipments.map((shipment) => shipment.id),
              ...this.customerIds,
              ...this.kitchenIds,
              ...this.zoneIds,
            ],
          },
        },
      });
      // Jobs and their items go with their orders.
      await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
      await prisma.dayCapacity.deleteMany({
        where: {
          vendorId: this.platformVendorId,
          date: { notIn: this.capacities.map((row) => row.date) },
        },
      });
      for (const row of this.capacities) {
        await prisma.dayCapacity.updateMany({
          where: { vendorId: this.platformVendorId, date: row.date },
          data: { ordersBooked: row.ordersBooked },
        });
      }
      // The season names its admin (restricting the user) and holds the slots orders name.
      if (this.savedSeason !== undefined) {
        await prisma.auditLog.deleteMany({
          where: {
            actorId: this.admin.userId,
            action: { startsWith: 'adha.' },
          },
        });
        await this.removeSeason();
        for (const table of SEASON_TABLES)
          for (const row of this.savedSeason[table] ?? [])
            await prisma.$executeRawUnsafe(
              `INSERT INTO "${table}" SELECT * FROM jsonb_populate_record(NULL::"${table}", $1::jsonb)`,
              JSON.stringify(row),
            );
      }
      await this.catalog.cleanUp();
      // Kitchen accesses restrict their kitchen: the users go first.
      await this.vendors.cleanUp();
      await prisma.kitchen.deleteMany({
        where: { id: { in: this.kitchenIds } },
      });
      await prisma.dish.deleteMany({ where: { id: { in: this.dishIds } } });
      await prisma.coverageZone.deleteMany({
        where: { id: { in: this.zoneIds } },
      });
    } finally {
      await this.app.close();
    }
  }
}
