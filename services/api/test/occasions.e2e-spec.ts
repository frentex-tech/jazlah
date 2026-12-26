import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import request from 'supertest';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { paymentsConfig } from '@config/payments.config';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { PrismaService } from '@infra/database/prisma.service';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import {
  FAKE_PAYMENT_SESSIONS,
  FakePaymentProvider,
} from '@integrations/payments/testing';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { ExpireOccasionQuotesUseCase } from '@modules/occasions/application/expire-occasion-quotes.use-case';
import { OccasionOrderEventsProcessor } from '@modules/occasions/occasion-order-events.processor';
import { ExpireOrderUseCase, ExpireOrdersForDayUseCase } from '@modules/orders';
import { CreatePlatformVendorUseCase } from '@modules/vendors';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { waitForWorkerEvent } from './support/wait-for-worker-event';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Detail = {
  id: string;
  number: string;
  status: string;
  reviewReason: string | null;
  changeRequestNote: string | null;
  estimateHalalas: number;
  quotedHalalas: number | null;
  totalHalalas: number;
  vatHalalas: number;
  depositPct: number | null;
  depositHalalas: number | null;
  balanceHalalas: number | null;
  quoteExpiresAt: string | null;
  quote: {
    carcassUnitHalalas: number | null;
    servicesHalalas: number;
    deliveryHalalas: number;
    expiresAt: string;
  } | null;
  lines: { unitPriceHalalas: number; estimateUnitPriceHalalas: number }[];
  allowedActions: string[];
  paymentMethods?: string[];
  refundOnCancelHalalas?: number | null;
  cancelledBy: string | null;
  cancelReason: string | null;
  timeline: { kind: string }[];
};
type Availability = {
  covered: boolean;
  earliestDate: string | null;
  days: { date: string; status: string; remaining: number }[];
  arrivalWindows: { start: string; end: string }[];
  pickupPoint: { name: { ar: string; en: string } } | null;
};

const ZONE = {
  type: 'Polygon',
  coordinates: [
    [
      [60, 25],
      [60.2, 25],
      [60.2, 25.2],
      [60, 25.2],
      [60, 25],
    ],
  ],
};
const INSIDE = { latitude: 25.1, longitude: 60.1 };
const OUTSIDE = { latitude: 25.1, longitude: 61.1 };
const WINDOWS = [
  { start: '08:00', end: '10:00' },
  { start: '12:00', end: '14:00' },
  { start: '17:00', end: '19:00' },
];
const HORIZON_DAYS = 30;
const LEAD_DAYS = 3;

/**
 * Occasion requests end to end (OCC-API-1, contract docs/contracts/v11-part3/occasions.md):
 * types, products, availability, the estimate (Ex A to the halala), auto and admin
 * quotes (Ex B), accept, change, cancel, reject, the expiry on read and by the job, the
 * admin queue and settings. Writes the `occasions` flag and the operations and occasion
 * settings singletons (restored afterwards), so it runs in the serial phase; it deletes
 * its requests, outbox facts, audit rows and day bookings.
 */
describe('Occasions (e2e)', () => {
  const clock = new TestClock();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let options: CatalogOptions;
  let admin: TestUser;
  let customer: TestUser;
  let other: TestUser;
  let productA: string;
  let sizeA: string;
  let productB: string;
  let sizeB: string;
  let aqiqahId: string;
  let addressId: string;
  let uncoveredAddressId: string;
  let otherAddressId: string;
  let zoneId: string;
  let today: string;
  let earliest: string;
  let fullDay: string;
  let closedDay: string;
  let eventDay: string;
  /** The day the payment tests book carcasses on, restored after the suite. */
  let payDay: string;
  let savedPayDayBooking: { date: Date; carcasses: number } | null = null;
  /** The day the stale-attempt tests book on (the pay day has no room left), restored after the suite. */
  let staleDay: string;
  let savedStaleDayBooking: { date: Date; carcasses: number } | null = null;
  let productC: string;
  let sizeC: string;
  /** Ex C's «مندي», cooked by a kitchen of the suite's own, removed after the orders. */
  let mandiId: string | null = null;
  let kitchenId: string | null = null;
  const fake = new FakePaymentProvider();
  let savedOperations: Awaited<
    ReturnType<PrismaService['operationsSettings']['findUniqueOrThrow']>
  >;
  let savedOccasionSettings: Awaited<
    ReturnType<PrismaService['occasionSettings']['findUniqueOrThrow']>
  >;
  let savedBooking: { date: Date; carcasses: number } | null = null;
  const staffRoleIds: string[] = [];

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const setFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object('occasions'::text, ${on}::boolean)
    WHERE "singleton"`;

  const settingsBody = (overrides: Record<string, unknown> = {}) => ({
    depositPct: 30,
    reviewThresholdCarcasses: 5,
    reviewThresholdHalalas: 1_000_000,
    balanceDueDaysBefore: 1,
    quoteValidityHours: 48,
    carcassesPerDay: 20,
    arrivalWindows: WINDOWS,
    productIds: [productA, productB],
    ...overrides,
  });

  /** Ex A: 2 × Naemi medium, fridge cut, vacuum, delivered. */
  const exA = (overrides: Record<string, unknown> = {}) => ({
    typeId: aqiqahId,
    hostName: 'أبو خالد',
    guestCount: 60,
    eventDate: eventDay,
    window: { start: '12:00', end: '14:00' },
    fulfilment: 'delivery',
    addressId,
    locationNote: 'استراحة الياسمين، البوابة الشرقية',
    lines: [
      {
        productId: productA,
        sizeId: sizeA,
        quantity: 2,
        cuttingStyleId: options.cuttingStyleId,
        packaging: 'vacuum',
        exclusionItemIds: [],
        cookDishId: null,
      },
    ],
    ...overrides,
  });
  /** Ex B: 8 × Harri large, the defaults for cut and packaging. */
  const exB = (overrides: Record<string, unknown> = {}) =>
    exA({
      hostName: 'خالد العتيبي',
      guestCount: 300,
      window: { start: '17:00', end: '19:00' },
      locationNote: null,
      lines: [{ productId: productB, sizeId: sizeB, quantity: 8 }],
      ...overrides,
    });

  const create = (
    body: object,
    key: string = randomUUID(),
    user: TestUser = customer,
  ) =>
    http()
      .post('/v1/customer/occasions')
      .set('Authorization', as(user))
      .set('Idempotency-Key', key)
      .send(body);
  const created = async (body: object = exA({ notes: null })) =>
    (await create(body).expect(201)).body as Detail;
  const customerGet = async (id: string, user: TestUser = customer) =>
    (
      await http()
        .get(`/v1/customer/occasions/${id}`)
        .set('Authorization', as(user))
        .expect(200)
    ).body as Detail;
  const adminGet = async (id: string) =>
    (
      await http()
        .get(`/v1/admin/occasions/${id}`)
        .set('Authorization', as(admin))
        .expect(200)
    ).body as Detail;
  const accept = (id: string, user: TestUser = customer) =>
    http()
      .post(`/v1/customer/occasions/${id}/accept-quote`)
      .set('Authorization', as(user));
  const cancel = (
    id: string,
    key: string = randomUUID(),
    body: object = { reason: 'تغيّر موعد المناسبة' },
  ) =>
    http()
      .post(`/v1/customer/occasions/${id}/cancel`)
      .set('Authorization', as(customer))
      .set('Idempotency-Key', key)
      .send(body);
  const quote = (id: string, body: object = EX_B_QUOTE) =>
    http()
      .post(`/v1/admin/occasions/${id}/quote`)
      .set('Authorization', as(admin))
      .send(body);
  const EX_B_QUOTE = {
    carcassUnitHalalas: 118_000,
    servicesHalalas: 49_567,
    deliveryHalalas: 5_000,
    note: 'شامل الذبح والتقطيع',
  };
  const notices = (requestId: string, kind: string) =>
    prisma.outboxEvent.count({
      where: {
        topic: 'notifications.transactional',
        AND: [
          { payload: { path: ['occasionRequestId'], equals: requestId } },
          { payload: { path: ['kind'], equals: kind } },
        ],
      },
    });
  const expireInDb = (id: string) =>
    prisma.occasionRequest.update({
      where: { id },
      data: { quoteExpiresAt: new Date(clock.now().getTime() - 1_000) },
    });

  async function platformProduct(
    overrides: Record<string, unknown>,
  ): Promise<{ productId: string; sizeId: string }> {
    const image = await catalog.image(admin, 'admin');
    const res = await http()
      .post('/v1/admin/products')
      .set('Authorization', as(admin))
      .send(catalog.body(options, [image], overrides))
      .expect(201);
    const productId = (res.body as { id: string }).id;
    catalog.rememberProduct(productId);
    await http()
      .post(`/v1/admin/products/${productId}/publish`)
      .set('Authorization', as(admin))
      .expect(200);
    const product = await http()
      .get(`/v1/public/products/${productId}`)
      .expect(200);
    const sizeId = (product.body as { sizes: { id: string }[] }).sizes[0]?.id;
    if (sizeId === undefined) throw new Error('Missing size');
    return { productId, sizeId };
  }

  async function address(
    user: TestUser,
    location: { latitude: number; longitude: number },
  ): Promise<string> {
    const res = await http()
      .post('/v1/customer/addresses')
      .set('Authorization', as(user))
      .send({ label: 'البيت', location, city: 'الرياض' })
      .expect(201);
    return (res.body as { id: string }).id;
  }

  /** A signed-in admin whose role has only `areas`. */
  async function staffWith(areas: string[]): Promise<TestUser> {
    const role = await prisma.staffRole.create({
      data: {
        nameAr: `دور مناسبات ${randomUUID()}`,
        nameEn: 'Occasions test role',
        permissions: areas,
      },
    });
    staffRoleIds.push(role.id);
    const phone = vendors.phone('occasions-staff');
    const user = await vendors.signIn(phone, 'customer');
    await prisma.userAccess.create({
      data: { userId: user.userId, audience: 'admin' },
    });
    await prisma.staffMember.create({
      data: { userId: user.userId, name: 'موظف المناسبات', roleId: role.id },
    });
    return vendors.signIn(phone, 'admin');
  }

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: CLOCK, useValue: clock },
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        { provide: FAKE_PAYMENT_SESSIONS, useValue: fake },
        {
          provide: paymentsConfig.KEY,
          useValue: {
            activeProvider: 'fake',
            deploymentEnv: 'development',
            publicBaseUrl: 'http://localhost',
            webBaseUrl: 'https://shop.example',
          },
        },
      ],
      workers: [OccasionOrderEventsProcessor],
    });
    prisma = app.get(PrismaService);
    // No Riyadh midnight while the suite runs, so its days stay the same.
    clock.keepClearOfDayChanges(2);
    vendors = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, vendors);
    admin = await vendors.admin();
    options = await catalog.options(admin);
    await app.get(CreatePlatformVendorUseCase, { strict: false }).execute();
    ({ productId: productA, sizeId: sizeA } = await platformProduct({
      name: { ar: 'خروف نعيمي', en: 'Naemi lamb' },
      sizes: [
        {
          approxWeightGrams: 18_000,
          priceHalalas: 140_000,
          tag: { ar: 'وسط', en: 'Medium' },
        },
      ],
      cuttings: [
        { cuttingStyleId: options.cuttingStyleId, extraPriceHalalas: 5_000 },
      ],
      packagings: [{ packaging: 'vacuum', extraPriceHalalas: 5_000 }],
    }));
    ({ productId: productB, sizeId: sizeB } = await platformProduct({
      name: { ar: 'حري', en: 'Harri' },
      sizes: [
        {
          approxWeightGrams: 25_000,
          priceHalalas: 135_000,
          tag: { ar: 'كبير', en: 'Large' },
        },
      ],
      cuttings: [
        { cuttingStyleId: options.cuttingStyleId, extraPriceHalalas: 3_000 },
      ],
      packagings: [],
    }));
    ({ productId: productC, sizeId: sizeC } = await platformProduct({
      name: { ar: 'ماعز', en: 'Goat' },
      sizes: [
        {
          approxWeightGrams: 12_000,
          priceHalalas: 85_000,
          tag: { ar: 'وسط', en: 'Medium' },
        },
      ],
      cuttings: [
        { cuttingStyleId: options.cuttingStyleId, extraPriceHalalas: 5_000 },
      ],
      packagings: [],
    }));
    const zone = await http()
      .post('/v1/admin/coverage-zones')
      .set('Authorization', as(admin))
      .send({
        name: { ar: 'منطقة المناسبات', en: 'Occasions test zone' },
        city: 'الرياض',
        polygon: ZONE,
      })
      .expect(201);
    zoneId = (zone.body as { id: string }).id;

    savedOperations = await prisma.operationsSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
    savedOccasionSettings = await prisma.occasionSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
    today = RiyadhCalendar.dateOf(clock.now());
    earliest = RiyadhCalendar.addDays(today, LEAD_DAYS);
    fullDay = RiyadhCalendar.addDays(earliest, 1);
    closedDay = RiyadhCalendar.addDays(earliest, 2);
    eventDay = RiyadhCalendar.addDays(earliest, 4);
    payDay = RiyadhCalendar.addDays(earliest, 5);
    staleDay = RiyadhCalendar.addDays(earliest, 6);
    const cutoffs = savedOperations.cutoffs as Record<string, unknown>;
    await prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        deliveryFeeHalalas: 2_500,
        bookingHorizonDays: HORIZON_DAYS,
        isPaused: false,
        codEnabled: true,
        codMaxOrderHalalas: null,
        codAllowedOrderTypes: [
          ...new Set([...savedOperations.codAllowedOrderTypes, 'occasion']),
        ],
        cutoffs: { ...cutoffs, occasion: { time: null, leadDays: LEAD_DAYS } },
        closedDays: [
          {
            date: closedDay,
            scope: 'both',
            reasonAr: 'إجازة',
            reasonEn: 'Holiday',
          },
        ],
      },
    });
    await setFlag(true);
    const day = new Date(`${fullDay}T00:00:00.000Z`);
    savedBooking = await prisma.occasionDayBooking.findUnique({
      where: { date: day },
    });
    savedPayDayBooking = await prisma.occasionDayBooking.findUnique({
      where: { date: new Date(`${payDay}T00:00:00.000Z`) },
    });
    savedStaleDayBooking = await prisma.occasionDayBooking.findUnique({
      where: { date: new Date(`${staleDay}T00:00:00.000Z`) },
    });
    await prisma.occasionDayBooking.upsert({
      where: { date: day },
      create: { date: day, carcasses: 20 },
      update: { carcasses: 20 },
    });
    aqiqahId = (
      await prisma.occasionType.findUniqueOrThrow({
        where: { code: 'aqiqah' },
      })
    ).id;
    await http()
      .put('/v1/admin/occasions/settings')
      .set('Authorization', as(admin))
      .send(settingsBody())
      .expect(200);

    customer = await vendors.customer('occasions');
    other = await vendors.customer('occasions-other');
    await http()
      .patch('/v1/customer/profile')
      .set('Authorization', as(customer))
      .send({ fullName: 'أبو خالد' })
      .expect(200);
    addressId = await address(customer, INSIDE);
    uncoveredAddressId = await address(customer, OUTSIDE);
    otherAddressId = await address(other, INSIDE);
  });

  afterAll(async () => {
    if (app === undefined) return;
    try {
      const userIds = [customer?.userId, other?.userId].filter(
        (id): id is string => id !== undefined,
      );
      const requests = await prisma.occasionRequest.findMany({
        where: { userId: { in: userIds } },
        select: { id: true },
      });
      const requestIds = requests.map(({ id }) => id);
      // Facts the notifications worker would turn into inbox items; none runs here.
      for (const userId of userIds)
        await prisma.outboxEvent.deleteMany({
          where: {
            topic: 'notifications.transactional',
            payload: { path: ['userId'], equals: userId },
          },
        });
      await prisma.auditLog.deleteMany({
        where: { entityId: { in: [...requestIds, zoneId] } },
      });
      await prisma.auditLog.deleteMany({
        where: { action: { startsWith: 'occasions.' }, actorId: admin.userId },
      });
      await prisma.idempotencyKey.deleteMany({
        where: {
          operation: { in: ['occasion-request', 'occasion-cancel'] },
          OR: userIds.map((id) => ({ key: { startsWith: `${id}:` } })),
        },
      });
      const orderIds = (
        await prisma.order.findMany({
          where: { occasionRequestId: { in: requestIds } },
          select: { id: true },
        })
      ).map(({ id }) => id);
      await prisma.idempotencyKey.deleteMany({
        where: {
          OR: [
            {
              operation: 'occasion-pay',
              OR: userIds.map((id) => ({ key: { startsWith: `${id}:` } })),
            },
            ...orderIds.map((id) => ({ key: { contains: id } })),
          ],
        },
      });
      // The request and its order point at each other; unlink before deleting.
      await prisma.occasionRequest.updateMany({
        where: { id: { in: requestIds } },
        data: { orderId: null },
      });
      await prisma.order.updateMany({
        where: { id: { in: orderIds } },
        data: { occasionRequestId: null },
      });
      await prisma.occasionRequest.deleteMany({
        where: { id: { in: requestIds } },
      });
      const payment = { orderId: { in: orderIds } };
      // The payment, wallet and vendor ledgers are insert-only in the application; a test removes its own rows.
      await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
      await prisma.orderRefund.deleteMany({ where: payment });
      await prisma.refund.deleteMany({ where: { payment } });
      await prisma.paymentEvent.deleteMany({ where: { payment } });
      await prisma.auditLog.deleteMany({
        where: { entityId: { in: orderIds } },
      });
      await prisma.payment.deleteMany({ where: payment });
      await prisma.walletTransaction.deleteMany({
        where: { wallet: { userId: { in: userIds } } },
      });
      await prisma.wallet.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.vendorLedgerEntry.deleteMany({ where: payment });
      await prisma.shipment.deleteMany({ where: payment });
      await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
      if (kitchenId !== null)
        await prisma.kitchen.deleteMany({ where: { id: kitchenId } });
      if (mandiId !== null) {
        await prisma.productCookOption.deleteMany({
          where: { dishId: mandiId },
        });
        await prisma.dish.deleteMany({ where: { id: mandiId } });
      }
      const stale = new Date(`${staleDay}T00:00:00.000Z`);
      if (savedStaleDayBooking === null)
        await prisma.occasionDayBooking.deleteMany({ where: { date: stale } });
      else
        await prisma.occasionDayBooking.update({
          where: { date: stale },
          data: { carcasses: savedStaleDayBooking.carcasses },
        });
      const paid = new Date(`${payDay}T00:00:00.000Z`);
      if (savedPayDayBooking === null)
        await prisma.occasionDayBooking.deleteMany({ where: { date: paid } });
      else
        await prisma.occasionDayBooking.update({
          where: { date: paid },
          data: { carcasses: savedPayDayBooking.carcasses },
        });
      const day = new Date(`${fullDay}T00:00:00.000Z`);
      if (savedBooking === null)
        await prisma.occasionDayBooking.deleteMany({ where: { date: day } });
      else
        await prisma.occasionDayBooking.update({
          where: { date: day },
          data: { carcasses: savedBooking.carcasses },
        });
      const saved = savedOccasionSettings;
      await prisma.occasionSettings.update({
        where: { singleton: true },
        data: {
          depositPct: saved.depositPct,
          reviewThresholdCarcasses: saved.reviewThresholdCarcasses,
          reviewThresholdHalalas: saved.reviewThresholdHalalas,
          balanceDueDaysBefore: saved.balanceDueDaysBefore,
          quoteValidityHours: saved.quoteValidityHours,
          carcassesPerDay: saved.carcassesPerDay,
          arrivalWindows: saved.arrivalWindows ?? [],
          productIds: saved.productIds,
        },
      });
      await prisma.operationsSettings.update({
        where: { singleton: true },
        data: {
          deliveryFeeHalalas: savedOperations.deliveryFeeHalalas,
          bookingHorizonDays: savedOperations.bookingHorizonDays,
          isPaused: savedOperations.isPaused,
          codEnabled: savedOperations.codEnabled,
          codMaxOrderHalalas: savedOperations.codMaxOrderHalalas,
          codAllowedOrderTypes: savedOperations.codAllowedOrderTypes,
          cutoffs: savedOperations.cutoffs ?? {},
          closedDays: savedOperations.closedDays ?? [],
          features: savedOperations.features ?? {},
        },
      });
      await prisma.coverageZone.deleteMany({ where: { id: zoneId } });
      await prisma.staffMember.deleteMany({
        where: { roleId: { in: staffRoleIds } },
      });
      await prisma.staffRole.deleteMany({
        where: { id: { in: staffRoleIds } },
      });
      await catalog.cleanUp();
      await vendors.cleanUp();
    } finally {
      await app
        .get<Queue>(getQueueToken(QUEUE_NAMES.occasionOrderEvents))
        .obliterate({ force: true });
      await app.close();
    }
  });

  it('answers FEATURE_DISABLED on every route but the settings while the flag is off', async () => {
    const id = randomUUID();
    await setFlag(false);
    try {
      const calls: [string, request.Test][] = [
        ['types', http().get('/v1/public/occasions/types')],
        [
          'products',
          http()
            .get('/v1/customer/occasions/products')
            .set('Authorization', as(customer)),
        ],
        [
          'availability',
          http()
            .get('/v1/customer/occasions/availability?fulfilment=pickup')
            .set('Authorization', as(customer)),
        ],
        [
          'estimate',
          http()
            .post('/v1/customer/occasions/estimate')
            .set('Authorization', as(customer))
            .send(exA()),
        ],
        ['create', create(exA())],
        [
          'list',
          http()
            .get('/v1/customer/occasions')
            .set('Authorization', as(customer)),
        ],
        [
          'detail',
          http()
            .get(`/v1/customer/occasions/${id}`)
            .set('Authorization', as(customer)),
        ],
        ['accept', accept(id)],
        [
          'request-change',
          http()
            .post(`/v1/customer/occasions/${id}/request-change`)
            .set('Authorization', as(customer))
            .send({ note: 'نبيها 3' }),
        ],
        ['cancel', cancel(id)],
        [
          'pay',
          http()
            .post(`/v1/customer/occasions/${id}/pay`)
            .set('Authorization', as(customer))
            .set('Idempotency-Key', randomUUID())
            .send({ part: 'deposit', method: 'mada' }),
        ],
        [
          'balance-cod',
          http()
            .post(`/v1/customer/occasions/${id}/balance-cod`)
            .set('Authorization', as(customer)),
        ],
        [
          'admin list',
          http().get('/v1/admin/occasions').set('Authorization', as(admin)),
        ],
        [
          'admin counts',
          http()
            .get('/v1/admin/occasions/counts')
            .set('Authorization', as(admin)),
        ],
        [
          'admin detail',
          http()
            .get(`/v1/admin/occasions/${id}`)
            .set('Authorization', as(admin)),
        ],
        ['admin quote', quote(id)],
        [
          'admin reject',
          http()
            .post(`/v1/admin/occasions/${id}/reject`)
            .set('Authorization', as(admin))
            .send({ reason: 'لا يتوفر' }),
        ],
      ];
      for (const [name, call] of calls) {
        const res = await call;
        expect({ name, status: res.status, body: res.body as object }).toEqual({
          name,
          status: 404,
          body: expect.objectContaining({
            code: 'FEATURE_DISABLED',
            details: { feature: 'occasions' },
          }) as object,
        });
      }
      // The admin prepares the settings before launch.
      await http()
        .get('/v1/admin/occasions/settings')
        .set('Authorization', as(admin))
        .expect(200);
      await http()
        .put('/v1/admin/occasions/settings')
        .set('Authorization', as(admin))
        .send(settingsBody())
        .expect(200);
    } finally {
      await setFlag(true);
    }
  });

  it('lists the five seeded types in order, to guests too', async () => {
    const res = await http().get('/v1/public/occasions/types').expect(200);
    const items = (res.body as { items: { code: string; name: object }[] })
      .items;
    expect(items.map((item) => item.code)).toEqual([
      'wedding',
      'aqiqah',
      'funeral',
      'eid',
      'other',
    ]);
    expect(items[1]).toMatchObject({
      name: { ar: 'عقيقة', en: 'Aqiqah' },
      imageUrl: null,
    });
  });

  it('lists the offered products in the settings order, to customers only', async () => {
    await http()
      .put('/v1/admin/occasions/settings')
      .set('Authorization', as(admin))
      .send(settingsBody({ productIds: [productB, productA] }))
      .expect(200);
    try {
      const res = await http()
        .get('/v1/customer/occasions/products')
        .set('Authorization', as(customer))
        .expect(200);
      const items = (res.body as { items: { id: string; sizes: object[] }[] })
        .items;
      expect(items.map((item) => item.id)).toEqual([productB, productA]);
      expect(items[1]).toMatchObject({
        sizes: [expect.objectContaining({ priceHalalas: 140_000 })],
        packagings: [{ packaging: 'vacuum', extraPriceHalalas: 5_000 }],
      });
    } finally {
      await http()
        .put('/v1/admin/occasions/settings')
        .set('Authorization', as(admin))
        .send(settingsBody())
        .expect(200);
    }
    await http().get('/v1/customer/occasions/products').expect(401);
    await http()
      .get('/v1/customer/occasions/products')
      .set('Authorization', as(admin))
      .expect(403);
  });

  it('shows the days from the lead time, with closed and full days, and the pickup point', async () => {
    const res = await http()
      .get('/v1/customer/occasions/availability')
      .query({ fulfilment: 'delivery', addressId })
      .set('Authorization', as(customer))
      .expect(200);
    const body = res.body as Availability;
    expect(body).toMatchObject({
      covered: true,
      earliestDate: earliest,
      arrivalWindows: WINDOWS,
      pickupPoint: null,
    });
    expect(body.days[0]).toEqual({
      date: earliest,
      status: 'available',
      remaining: 20,
    });
    expect(body.days.at(-1)?.date).toBe(
      RiyadhCalendar.addDays(today, HORIZON_DAYS - 1),
    );
    expect(body.days).toHaveLength(HORIZON_DAYS - LEAD_DAYS);
    expect(body.days.find((d) => d.date === fullDay)).toEqual({
      date: fullDay,
      status: 'full',
      remaining: 0,
    });
    expect(body.days.find((d) => d.date === closedDay)).toEqual({
      date: closedDay,
      status: 'closed',
      remaining: 0,
    });

    const uncovered = await http()
      .get('/v1/customer/occasions/availability')
      .query({ fulfilment: 'delivery', addressId: uncoveredAddressId })
      .set('Authorization', as(customer))
      .expect(200);
    expect(uncovered.body).toMatchObject({ covered: false, days: [] });

    const pickup = await http()
      .get('/v1/customer/occasions/availability')
      .query({ fulfilment: 'pickup' })
      .set('Authorization', as(customer))
      .expect(200);
    const pickupBody = pickup.body as Availability;
    expect(pickupBody.covered).toBe(true);
    expect(pickupBody.pickupPoint).toEqual(
      expect.objectContaining({ name: expect.any(Object) as object }),
    );
    expect(pickupBody.earliestDate).toBe(earliest);

    for (const query of [
      {},
      { fulfilment: 'drone' },
      { fulfilment: 'delivery' },
    ]) {
      const bad = await http()
        .get('/v1/customer/occasions/availability')
        .query(query)
        .set('Authorization', as(customer))
        .expect(400);
      expect(bad.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    }
    await http()
      .get('/v1/customer/occasions/availability')
      .query({ fulfilment: 'delivery', addressId: otherAddressId })
      .set('Authorization', as(customer))
      .expect(404);
    await http()
      .get('/v1/customer/occasions/availability?fulfilment=pickup')
      .expect(401);
  });

  it('estimates Ex A to the halala and stores nothing', async () => {
    const before = await prisma.occasionRequest.count({
      where: { userId: customer.userId },
    });
    const res = await http()
      .post('/v1/customer/occasions/estimate')
      .set('Authorization', as(customer))
      .send(exA())
      .expect(200);
    expect(res.body).toMatchObject({
      totalHalalas: 302_500,
      vatHalalas: 39_457,
      depositPct: 30,
      depositHalalas: 90_750,
      balanceHalalas: 211_750,
      needsQuote: false,
      reviewReason: null,
      lines: [
        {
          id: null,
          productId: productA,
          packaging: 'vacuum',
          quantity: 2,
          estimateUnitPriceHalalas: 150_000,
          unitPriceHalalas: 150_000,
          cookExtraHalalas: 0,
          totalHalalas: 300_000,
        },
      ],
      breakdown: [
        { kind: 'line', amountHalalas: 300_000 },
        { kind: 'delivery', amountHalalas: 2_500 },
        { kind: 'vat', amountHalalas: 39_457 },
      ],
    });
    expect(
      await prisma.occasionRequest.count({
        where: { userId: customer.userId },
      }),
    ).toBe(before);
    // Ex B's estimate says it needs a quote, for its carcasses first.
    const large = await http()
      .post('/v1/customer/occasions/estimate')
      .set('Authorization', as(customer))
      .send(exB())
      .expect(200);
    expect(large.body).toMatchObject({
      totalHalalas: 8 * 138_000 + 2_500,
      needsQuote: true,
      reviewReason: 'carcasses',
    });
    // Lines only (the details step, before the day and place): delivery by default, its fee counted.
    const linesOnly = await http()
      .post('/v1/customer/occasions/estimate')
      .set('Authorization', as(customer))
      .send({ lines: exA().lines })
      .expect(200);
    expect(linesOnly.body).toMatchObject({
      totalHalalas: 302_500,
      needsQuote: false,
      reviewReason: null,
    });
    await http()
      .post('/v1/customer/occasions/estimate')
      .send(exA())
      .expect(401);
  });

  it('auto-quotes a small request at the estimate for 48 hours, once per Idempotency-Key', async () => {
    const key = randomUUID();
    const before = clock.now().getTime();
    const res = await create(exA({ notes: null }), key).expect(201);
    const after = clock.now().getTime();
    const detail = res.body as Detail;
    expect(detail).toMatchObject({
      status: 'quoted',
      reviewReason: null,
      estimateHalalas: 302_500,
      quotedHalalas: 302_500,
      totalHalalas: 302_500,
      vatHalalas: 39_457,
      depositPct: 30,
      depositHalalas: 90_750,
      balanceHalalas: 211_750,
      quote: {
        carcassUnitHalalas: null,
        servicesHalalas: 0,
        deliveryHalalas: 2_500,
      },
      paymentMethods: [],
      refundOnCancelHalalas: 0,
      cancelledBy: null,
    });
    expect(detail.number).toMatch(/^OC-\d+$/);
    expect(detail.allowedActions).toEqual(
      expect.arrayContaining(['accept', 'request_change', 'cancel']),
    );
    const expiresAt = new Date(detail.quoteExpiresAt ?? '').getTime();
    expect(expiresAt).toBeGreaterThanOrEqual(before + 48 * 3_600_000);
    expect(expiresAt).toBeLessThanOrEqual(after + 48 * 3_600_000);
    expect(detail.quote?.expiresAt).toBe(detail.quoteExpiresAt);
    expect(detail.timeline.map((entry) => entry.kind)).toEqual([
      'created',
      'quoted',
    ]);
    expect(detail).toEqual(await customerGet(detail.id));
    // The automatic quote sends no `occasion_quoted`.
    expect(await notices(detail.id, 'occasion_quoted')).toBe(0);

    const replay = await create(exA({ notes: null }), key).expect(201);
    expect((replay.body as Detail).id).toBe(detail.id);
    const reused = await create(exA({ guestCount: 61 }), key).expect(422);
    expect(reused.body).toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
    expect(
      await prisma.occasionRequest.count({
        where: { userId: customer.userId },
      }),
    ).toBeGreaterThanOrEqual(1);
    const missingKey = await http()
      .post('/v1/customer/occasions')
      .set('Authorization', as(customer))
      .send(exA())
      .expect(400);
    expect(missingKey.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    await http().post('/v1/customer/occasions').send(exA()).expect(401);

    const mine = await http()
      .get('/v1/customer/occasions')
      .set('Authorization', as(customer))
      .expect(200);
    expect(
      (mine.body as { items: { id: string; nextAction: string | null }[] })
        .items[0],
    ).toMatchObject({ id: detail.id, nextAction: 'accept' });
    expect(
      (mine.body as { items: { city: { ar: string; en: string } | null }[] })
        .items[0]?.city,
    ).toEqual({ ar: 'الرياض', en: 'الرياض' });
    const theirs = await http()
      .get('/v1/customer/occasions')
      .set('Authorization', as(other))
      .expect(200);
    expect((theirs.body as { items: unknown[] }).items).toEqual([]);
  });

  it('sends a large request for review, prices Ex B, notifies once, and the customer accepts', async () => {
    const large = await created(exB());
    expect(large).toMatchObject({
      status: 'needs_quote',
      reviewReason: 'carcasses',
      quote: null,
      quotedHalalas: null,
      quoteExpiresAt: null,
      estimateHalalas: 8 * 138_000 + 2_500,
      totalHalalas: 8 * 138_000 + 2_500,
      allowedActions: ['cancel'],
    });
    const noted = await created(exA({ notes: 'نبي الذبح بعد العصر' }));
    expect(noted).toMatchObject({
      status: 'needs_quote',
      reviewReason: 'notes',
    });
    expect(
      (await adminGet(noted.id)).allowedActions.sort((a, b) =>
        a.localeCompare(b),
      ),
    ).toEqual(['quote', 'reject']);

    const invalid = await quote(large.id, {
      ...EX_B_QUOTE,
      carcassUnitHalalas: 0,
    }).expect(400);
    expect(invalid.body).toMatchObject({ code: 'VALIDATION_FAILED' });

    const res = await quote(large.id).expect(200);
    const quoted = res.body as Detail & { quote: { quotedBy: unknown } };
    expect(quoted).toMatchObject({
      status: 'quoted',
      reviewReason: 'carcasses',
      quotedHalalas: 998_567,
      totalHalalas: 998_567,
      vatHalalas: 130_248,
      depositPct: 30,
      depositHalalas: 299_570,
      balanceHalalas: 698_997,
      quote: {
        carcassUnitHalalas: 118_000,
        servicesHalalas: 49_567,
        deliveryHalalas: 5_000,
        note: 'شامل الذبح والتقطيع',
        quotedBy: { id: admin.userId },
      },
      lines: [{ unitPriceHalalas: 118_000, estimateUnitPriceHalalas: 138_000 }],
      allowedActions: ['reject'],
    });
    expect(quoted).not.toHaveProperty('paymentMethods');
    expect(quoted).toEqual(await adminGet(large.id));
    expect(await notices(large.id, 'occasion_quoted')).toBe(1);
    expect(
      await prisma.auditLog.count({
        where: { action: 'occasions.request.quoted', entityId: large.id },
      }),
    ).toBe(1);

    const again = await quote(large.id).expect(409);
    expect(again.body).toMatchObject({ code: 'QUOTE_NOT_ALLOWED' });

    const accepted = await accept(large.id).expect(200);
    expect(accepted.body).toMatchObject({
      status: 'accepted',
      paymentMethods: ['mada', 'card'],
      allowedActions: expect.arrayContaining([
        'pay_deposit',
        'pay_full',
        'cancel',
      ]) as string[],
    });
    expect(accepted.body).toEqual(await customerGet(large.id));
    const twice = await accept(large.id).expect(409);
    expect(twice.body).toMatchObject({
      code: 'OCCASION_ACTION_NOT_ALLOWED',
      details: { status: 'accepted', action: 'accept' },
    });
    await quote(large.id).expect(409);
    expect(await notices(large.id, 'occasion_quoted')).toBe(1);
  });

  it('expires a quote on read, refuses its accept, and the job expires another once', async () => {
    const onRead = await created();
    await expireInDb(onRead.id);
    const refused = await accept(onRead.id).expect(409);
    expect(refused.body).toMatchObject({ code: 'OCCASION_QUOTE_EXPIRED' });
    const shown = await customerGet(onRead.id);
    expect(shown).toMatchObject({ status: 'expired' });
    expect(shown.allowedActions).not.toContain('accept');
    expect(shown.timeline.map((entry) => entry.kind)).toContain('expired');
    const stillRefused = await accept(onRead.id).expect(409);
    expect(stillRefused.body).toMatchObject({ code: 'OCCASION_QUOTE_EXPIRED' });
    expect(await notices(onRead.id, 'occasion_expired')).toBe(1);

    const byJob = await created();
    await expireInDb(byJob.id);
    const job = app.get(ExpireOccasionQuotesUseCase, { strict: false });
    expect(await job.execute()).toBeGreaterThanOrEqual(1);
    expect(await job.execute()).toBe(0);
    expect(
      (
        await prisma.occasionRequest.findUniqueOrThrow({
          where: { id: byJob.id },
        })
      ).status,
    ).toBe('expired');
    expect(await notices(byJob.id, 'occasion_expired')).toBe(1);
    expect(await notices(onRead.id, 'occasion_expired')).toBe(1);

    // An admin quotes an expired request again.
    const requoted = await quote(byJob.id).expect(200);
    expect(requoted.body).toMatchObject({
      status: 'quoted',
      quotedHalalas: 118_000 * 2 + 49_567 + 5_000,
    });
    expect(requoted.body).toEqual(await adminGet(byJob.id));
    expect(await notices(byJob.id, 'occasion_quoted')).toBe(1);
  });

  it('takes a change request on a quote, clearing the quote', async () => {
    const quoted = await created();
    const blank = await http()
      .post(`/v1/customer/occasions/${quoted.id}/request-change`)
      .set('Authorization', as(customer))
      .send({ note: '' })
      .expect(400);
    expect(blank.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    const res = await http()
      .post(`/v1/customer/occasions/${quoted.id}/request-change`)
      .set('Authorization', as(customer))
      .send({ note: 'نبيها 3 بدل 2' })
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'needs_quote',
      reviewReason: 'change_request',
      changeRequestNote: 'نبيها 3 بدل 2',
      quote: null,
      quotedHalalas: null,
      quoteExpiresAt: null,
      totalHalalas: 302_500,
      lines: [{ unitPriceHalalas: 150_000, estimateUnitPriceHalalas: 150_000 }],
    });
    expect(res.body).toEqual(await customerGet(quoted.id));
    expect((res.body as Detail).timeline.map((entry) => entry.kind)).toContain(
      'change_requested',
    );
    const again = await http()
      .post(`/v1/customer/occasions/${quoted.id}/request-change`)
      .set('Authorization', as(customer))
      .send({ note: 'مرة ثانية' })
      .expect(409);
    expect(again.body).toMatchObject({
      code: 'OCCASION_ACTION_NOT_ALLOWED',
      details: { status: 'needs_quote', action: 'request_change' },
    });
  });

  it('lets the customer cancel once and the admin reject, with a notification', async () => {
    const quoted = await created();
    const key = randomUUID();
    const res = await cancel(quoted.id, key).expect(200);
    expect(res.body).toMatchObject({
      status: 'cancelled',
      cancelledBy: 'customer',
      cancelReason: 'تغيّر موعد المناسبة',
      allowedActions: [],
      refundOnCancelHalalas: null,
    });
    expect(res.body).toEqual(await customerGet(quoted.id));
    const replay = await cancel(quoted.id, key).expect(200);
    expect((replay.body as Detail).id).toBe(quoted.id);
    await cancel(quoted.id, key, { reason: 'سبب آخر' }).expect(422);
    const again = await cancel(quoted.id).expect(409);
    expect(again.body).toMatchObject({
      code: 'OCCASION_ACTION_NOT_ALLOWED',
      details: { status: 'cancelled', action: 'cancel' },
    });
    await http()
      .post(`/v1/customer/occasions/${quoted.id}/cancel`)
      .set('Authorization', as(customer))
      .send({})
      .expect(400);

    const waiting = await created(exB());
    const reject = (body: object) =>
      http()
        .post(`/v1/admin/occasions/${waiting.id}/reject`)
        .set('Authorization', as(admin))
        .send(body);
    await reject({ reason: '' }).expect(400);
    const rejected = await reject({ reason: 'لا يتوفر العدد' }).expect(200);
    expect(rejected.body).toMatchObject({
      status: 'cancelled',
      cancelledBy: 'admin',
      cancelReason: 'لا يتوفر العدد',
      allowedActions: [],
    });
    expect(rejected.body).toEqual(await adminGet(waiting.id));
    expect(await notices(waiting.id, 'occasion_rejected')).toBe(1);
    expect(
      await prisma.auditLog.count({
        where: { action: 'occasions.request.rejected', entityId: waiting.id },
      }),
    ).toBe(1);
    const twice = await reject({ reason: 'مرة ثانية' }).expect(409);
    expect(twice.body).toMatchObject({ code: 'OCCASION_ACTION_NOT_ALLOWED' });
    const quoteCancelled = await quote(waiting.id).expect(409);
    expect(quoteCancelled.body).toMatchObject({ code: 'QUOTE_NOT_ALLOWED' });
  });

  it('refuses a request that breaks a rule, by its code', async () => {
    const line = exA().lines[0];
    const cases: [string, object, number, object][] = [
      [
        'pickup with a cook dish',
        exA({
          fulfilment: 'pickup',
          addressId: undefined,
          lines: [{ ...line, cookDishId: randomUUID() }],
        }),
        422,
        { code: 'FULFILMENT_NOT_SUPPORTED' },
      ],
      [
        'a cook dish',
        exA({ lines: [{ ...line, cookDishId: randomUUID() }] }),
        422,
        { code: 'COOK_OPTION_INVALID' },
      ],
      [
        'a product not offered',
        exA({ lines: [{ ...line, productId: options.categoryId }] }),
        422,
        {
          code: 'OCCASION_PRODUCT_NOT_OFFERED',
          details: { productId: options.categoryId },
        },
      ],
      [
        'inside the lead time',
        exA({ eventDate: RiyadhCalendar.addDays(earliest, -1) }),
        409,
        { code: 'DAY_NOT_AVAILABLE', details: { reason: 'PAST_CUTOFF' } },
      ],
      [
        'a closed day',
        exA({ eventDate: closedDay }),
        409,
        { code: 'DAY_NOT_AVAILABLE', details: { reason: 'CLOSED' } },
      ],
      [
        'after the horizon',
        exA({ eventDate: RiyadhCalendar.addDays(today, HORIZON_DAYS) }),
        409,
        { code: 'DAY_NOT_AVAILABLE', details: { reason: 'OUTSIDE_HORIZON' } },
      ],
      ['a full day', exA({ eventDate: fullDay }), 409, { code: 'DAY_FULL' }],
      [
        'an uncovered address',
        exA({ addressId: uncoveredAddressId }),
        422,
        { code: 'ADDRESS_NOT_COVERED' },
      ],
      [
        "another customer's address",
        exA({ addressId: otherAddressId }),
        404,
        { code: 'NOT_FOUND' },
      ],
      [
        'a window not offered',
        exA({ window: { start: '10:00', end: '12:00' } }),
        400,
        {
          code: 'VALIDATION_FAILED',
          details: [{ field: 'window', constraints: ['isArrivalWindow'] }],
        },
      ],
      [
        'an unknown type',
        exA({ typeId: randomUUID() }),
        400,
        {
          code: 'VALIDATION_FAILED',
          details: [{ field: 'typeId', constraints: ['exists'] }],
        },
      ],
      [
        'a short host name',
        exA({ hostName: 'أ' }),
        400,
        { code: 'VALIDATION_FAILED' },
      ],
      ['no lines', exA({ lines: [] }), 400, { code: 'VALIDATION_FAILED' }],
      [
        'a delivery without an address',
        exA({ addressId: undefined }),
        400,
        { code: 'VALIDATION_FAILED' },
      ],
    ];
    const before = await prisma.occasionRequest.count({
      where: { userId: customer.userId },
    });
    for (const [name, body, status, expected] of cases) {
      const res = await create(body);
      expect({ name, status: res.status, body: res.body as object }).toEqual({
        name,
        status,
        body: expect.objectContaining(expected) as object,
      });
    }
    expect(
      await prisma.occasionRequest.count({
        where: { userId: customer.userId },
      }),
    ).toBe(before);
  });

  it('keeps requests to their owner and the queue to staff with `orders`', async () => {
    const mine = await created();
    await http()
      .get(`/v1/customer/occasions/${mine.id}`)
      .set('Authorization', as(other))
      .expect(404);
    await accept(mine.id, other).expect(404);
    await http()
      .post(`/v1/customer/occasions/${mine.id}/cancel`)
      .set('Authorization', as(other))
      .set('Idempotency-Key', randomUUID())
      .send({})
      .expect(404);
    await http()
      .post(`/v1/customer/occasions/${mine.id}/request-change`)
      .set('Authorization', as(other))
      .send({ note: 'تغيير' })
      .expect(404);
    await http().get(`/v1/customer/occasions/${mine.id}`).expect(401);
    await http().get('/v1/admin/occasions').expect(401);
    await http()
      .get('/v1/admin/occasions')
      .set('Authorization', as(customer))
      .expect(403);
    await quote(randomUUID()).expect(404);

    const complaintsDesk = await staffWith(['complaints']);
    for (const call of [
      http().get('/v1/admin/occasions'),
      http().get('/v1/admin/occasions/counts'),
      http().get(`/v1/admin/occasions/${mine.id}`),
      http().post(`/v1/admin/occasions/${mine.id}/quote`).send(EX_B_QUOTE),
      http()
        .post(`/v1/admin/occasions/${mine.id}/reject`)
        .send({ reason: 'لا' }),
      http().get('/v1/admin/occasions/settings'),
    ]) {
      const res = await call
        .set('Authorization', as(complaintsDesk))
        .expect(403);
      expect(res.body).toMatchObject({ code: 'PERMISSION_DENIED' });
    }
    const ordersDesk = await staffWith(['orders']);
    await http()
      .get(`/v1/admin/occasions/${mine.id}`)
      .set('Authorization', as(ordersDesk))
      .expect(200);
    await http()
      .put('/v1/admin/occasions/settings')
      .set('Authorization', as(ordersDesk))
      .send(settingsBody())
      .expect(403);
  });

  it('accepts a quote once under two parallel accepts', async () => {
    const quoted = await created();
    const answers = await Promise.all([accept(quoted.id), accept(quoted.id)]);
    expect(answers.map((res) => res.status).sort()).toEqual([200, 409]);
    const loser = answers.find((res) => res.status === 409);
    expect(loser?.body).toMatchObject({ code: 'OCCASION_ACTION_NOT_ALLOWED' });
    const detail = await customerGet(quoted.id);
    expect(detail.status).toBe('accepted');
    expect(
      detail.timeline.filter((entry) => entry.kind === 'accepted'),
    ).toHaveLength(1);
  });

  it('puts needs_quote first in the admin queue, finds by number and counts per status', async () => {
    const waiting = await created(exB());
    const res = await http()
      .get('/v1/admin/occasions')
      .query({ limit: 50 })
      .set('Authorization', as(admin))
      .expect(200);
    const statuses = (res.body as { items: { status: string }[] }).items.map(
      (item) => item.status,
    );
    const firstOther = statuses.findIndex((status) => status !== 'needs_quote');
    expect(firstOther).toBeGreaterThan(0);
    expect(statuses.slice(firstOther)).not.toContain('needs_quote');

    const found = await http()
      .get('/v1/admin/occasions')
      .query({ q: waiting.number })
      .set('Authorization', as(admin))
      .expect(200);
    expect(found.body).toMatchObject({
      items: [
        {
          id: waiting.id,
          number: waiting.number,
          status: 'needs_quote',
          reviewReason: 'carcasses',
          carcasses: 8,
          customer: { id: customer.userId },
        },
      ],
    });
    const quotedOnly = await http()
      .get('/v1/admin/occasions')
      .query({ status: 'quoted', limit: 50 })
      .set('Authorization', as(admin))
      .expect(200);
    expect(
      (quotedOnly.body as { items: { status: string }[] }).items.every(
        (item) => item.status === 'quoted',
      ),
    ).toBe(true);
    await http()
      .get('/v1/admin/occasions')
      .query({ status: 'draft' })
      .set('Authorization', as(admin))
      .expect(400);

    const counts = await http()
      .get('/v1/admin/occasions/counts')
      .set('Authorization', as(admin))
      .expect(200);
    const rows = await prisma.occasionRequest.groupBy({
      by: ['status'],
      _count: { _all: true },
    });
    const expected: Record<string, number> = {
      needs_quote: 0,
      quoted: 0,
      accepted: 0,
      deposit_paid: 0,
      scheduled: 0,
      fulfilled: 0,
      cancelled: 0,
      expired: 0,
      balanceOverdue: 0,
    };
    for (const row of rows) expected[row.status] = row._count._all;
    expect(counts.body).toEqual(expected);
  });

  it('validates and audits the settings', async () => {
    const put = (body: object) =>
      http()
        .put('/v1/admin/occasions/settings')
        .set('Authorization', as(admin))
        .send(body);
    const invalid: [object, string, string | undefined][] = [
      [settingsBody({ depositPct: 0 }), 'depositPct', undefined],
      [
        settingsBody({ quoteValidityHours: 169 }),
        'quoteValidityHours',
        undefined,
      ],
      [settingsBody({ carcassesPerDay: 1001 }), 'carcassesPerDay', undefined],
      [
        settingsBody({
          arrivalWindows: [
            { start: '08:00', end: '11:00' },
            { start: '10:00', end: '12:00' },
          ],
        }),
        'arrivalWindows',
        'overlap',
      ],
      [
        settingsBody({ arrivalWindows: [{ start: '12:00', end: '10:00' }] }),
        'arrivalWindows',
        'endBeforeStart',
      ],
      [
        settingsBody({ productIds: [options.categoryId] }),
        'productIds',
        'platformVendorProduct',
      ],
    ];
    for (const [body, field, constraint] of invalid) {
      const res = await put(body);
      expect({ field, status: res.status }).toEqual({ field, status: 400 });
      const details = (res.body as { details: { field: string }[] }).details;
      expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
      expect(details.map((d) => d.field)).toEqual(
        expect.arrayContaining([expect.stringMatching(`^${field}`)]),
      );
      if (constraint !== undefined)
        expect(details).toEqual([{ field, constraints: [constraint] }]);
    }
    const auditsBefore = await prisma.auditLog.count({
      where: { action: 'occasions.settings.updated', actorId: admin.userId },
    });
    const body = settingsBody({ depositPct: 25, quoteValidityHours: 24 });
    const saved = await put(body).expect(200);
    expect(saved.body).toEqual(body);
    const read = await http()
      .get('/v1/admin/occasions/settings')
      .set('Authorization', as(admin))
      .expect(200);
    expect(read.body).toEqual(body);
    expect(
      await prisma.auditLog.count({
        where: { action: 'occasions.settings.updated', actorId: admin.userId },
      }),
    ).toBe(auditsBefore + 1);
    await put(settingsBody()).expect(200);
  });

  describe('payments (#122)', () => {
    type Paid = {
      occasion: Detail & {
        orderNumber: string | null;
        paidHalalas: number;
        balanceStatus: string;
        balanceMethod: string | null;
      };
      payment: {
        id: string;
        status: string;
        amountHalalas: number;
        nextAction: { type: string } | null;
      };
    };
    type AdminOrder = {
      totalHalalas: number;
      paidHalalas: number;
      cashToCollectHalalas: number;
      status: string;
      refundableHalalas: number;
      timeline: {
        kind: string;
        amountHalalas: number | null;
        occasionPart: string | null;
      }[];
    };
    const setFeature = (name: string, on: boolean) => prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = "features" || jsonb_build_object(${name}::text, ${on}::boolean)
      WHERE "singleton"`;
    const payDayBooked = async () =>
      (
        await prisma.occasionDayBooking.findUnique({
          where: { date: new Date(`${payDay}T00:00:00.000Z`) },
        })
      )?.carcasses ?? 0;
    const pay = (
      id: string,
      body: object,
      key: string = randomUUID(),
      user: TestUser = customer,
    ) =>
      http()
        .post(`/v1/customer/occasions/${id}/pay`)
        .set('Authorization', as(user))
        .set('Idempotency-Key', key)
        .send(body);
    const paid = async (id: string, part: string) =>
      (await pay(id, { part, method: 'mada' }).expect(200)).body as Paid;
    async function capture(paymentId: string): Promise<void> {
      const callback = fake.resolve(paymentId, 'captured');
      if (callback === null) throw new Error('Missing fake session');
      await http()
        .post('/v1/webhooks/payments/fake')
        .set('Content-Type', 'application/json')
        .set(
          'x-fake-payment-signature',
          callback.headers['x-fake-payment-signature'],
        )
        .send(callback.rawBody.toString('utf8'))
        .expect(200);
    }
    const orderOf = async (requestId: string) => {
      const row = await prisma.occasionRequest.findUniqueOrThrow({
        where: { id: requestId },
        select: { orderId: true },
      });
      if (row.orderId === null) throw new Error('Missing order');
      return row.orderId;
    };
    const adminOrder = async (orderId: string) =>
      (
        await http()
          .get(`/v1/admin/orders/${orderId}`)
          .set('Authorization', as(admin))
          .expect(200)
      ).body as AdminOrder;
    /** Ex A on the pay day (or `day`), accepted. */
    const acceptedExA = async (day: string = payDay) => {
      const detail = await created(exA({ notes: null, eventDate: day }));
      await accept(detail.id).expect(200);
      return detail;
    };
    /** Ex A with its deposit and balance captured. */
    const fullyPaidExA = async (day: string = payDay) => {
      const detail = await acceptedExA(day);
      await capture((await paid(detail.id, 'deposit')).payment.id);
      await capture((await paid(detail.id, 'balance')).payment.id);
      return detail;
    };
    /** Waits for the order-events job of an order to finish. */
    const followed = (orderId: string) =>
      waitForWorkerEvent(
        app.get(OccasionOrderEventsProcessor).worker,
        'completed',
        (job) => (job.data as { orderId?: string }).orderId === orderId,
      );

    beforeAll(async () => {
      await setFeature('wallet', true);
      await setFeature('cancellation', true);
    });

    it('takes Ex A’s deposit of 90,750 then its balance of 211,750 on one order of 302,500, one timeline line each', async () => {
      const detail = await acceptedExA();
      const before = await payDayBooked();
      const key = randomUUID();
      const deposit = (
        await pay(detail.id, { part: 'deposit', method: 'mada' }, key).expect(
          200,
        )
      ).body as Paid;
      expect(deposit.payment).toMatchObject({
        status: 'initiated',
        amountHalalas: 90_750,
        nextAction: { type: 'redirect' },
      });
      expect(await payDayBooked()).toBe(before + 2);
      const replay = (
        await pay(detail.id, { part: 'deposit', method: 'mada' }, key).expect(
          200,
        )
      ).body as Paid;
      expect(replay.payment.id).toBe(deposit.payment.id);
      const reused = await pay(
        detail.id,
        { part: 'deposit', method: 'card' },
        key,
      ).expect(422);
      expect(reused.body).toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
      await capture(deposit.payment.id);
      const afterDeposit = (await customerGet(detail.id)) as Paid['occasion'];
      expect(afterDeposit).toMatchObject({
        status: 'deposit_paid',
        paidHalalas: 90_750,
        balanceStatus: 'due',
      });
      expect(afterDeposit.allowedActions).toEqual(
        expect.arrayContaining(['pay_balance', 'choose_cod_balance', 'cancel']),
      );
      const balance = await paid(detail.id, 'balance');
      expect(balance.payment.amountHalalas).toBe(211_750);
      await capture(balance.payment.id);
      expect(await customerGet(detail.id)).toMatchObject({
        status: 'scheduled',
        paidHalalas: 302_500,
        balanceMethod: 'online',
      });
      const order = await adminOrder(await orderOf(detail.id));
      expect(order).toMatchObject({
        totalHalalas: 302_500,
        paidHalalas: 302_500,
        status: 'confirmed',
      });
      expect(
        order.timeline
          .filter((t) => t.kind === 'payment_captured')
          .map((t) => [t.occasionPart, t.amountHalalas])
          .sort(),
      ).toEqual([
        ['balance', 211_750],
        ['deposit', 90_750],
      ]);
    });

    it('refuses preparing with OCCASION_BALANCE_UNPAID while only the deposit is paid', async () => {
      const detail = await acceptedExA();
      await capture((await paid(detail.id, 'deposit')).payment.id);
      const orderId = await orderOf(detail.id);
      const refused = await http()
        .post(`/v1/admin/orders/${orderId}/transition`)
        .set('Authorization', as(admin))
        .send({ to: 'preparing' })
        .expect(409);
      expect(refused.body).toMatchObject({ code: 'OCCASION_BALANCE_UNPAID' });
    });

    it('cancels Ex A after both payments with the card refunds newest first: 211,750 then 90,750', async () => {
      const detail = await fullyPaidExA();
      const orderId = await orderOf(detail.id);
      const payments = await prisma.payment.findMany({
        where: { orderId },
        select: { id: true, occasionPart: true },
      });
      const idOf = (part: string) =>
        payments.find((p) => p.occasionPart === part)?.id;
      const before = await payDayBooked();
      const done = followed(orderId);
      const res = await cancel(detail.id, randomUUID(), {
        reason: 'تغيّر موعد المناسبة',
        refundTo: 'card',
      }).expect(200);
      expect(res.body).toMatchObject({ status: 'cancelled' });
      const refunds = await prisma.orderRefund.findMany({
        where: { orderId },
        orderBy: { amountHalalas: 'desc' },
        select: { amountHalalas: true, destination: true, paymentId: true },
      });
      expect(refunds).toEqual([
        {
          amountHalalas: 211_750n,
          destination: 'original',
          paymentId: idOf('balance'),
        },
        {
          amountHalalas: 90_750n,
          destination: 'original',
          paymentId: idOf('deposit'),
        },
      ]);
      await done;
      expect(await payDayBooked()).toBe(before - 2);
    });

    it('cancels Ex A after both payments to the wallet in one movement of 302,500', async () => {
      const detail = await fullyPaidExA();
      const orderId = await orderOf(detail.id);
      await cancel(detail.id, randomUUID(), {
        reason: 'تغيّر موعد المناسبة',
        refundTo: 'wallet',
      }).expect(200);
      const movements = await prisma.walletTransaction.findMany({
        where: { orderId, kind: 'order_refund' },
        select: { amountHalalas: true },
      });
      expect(movements).toEqual([{ amountHalalas: 302_500 }]);
      expect(
        await prisma.orderRefund.count({
          where: { orderId, destination: 'original' },
        }),
      ).toBe(0);
    });

    it('refunds 500,000 of Ex B on its balance payment when the admin cancels out for delivery, keeping the carcasses', async () => {
      const large = await created(exB({ notes: null, eventDate: payDay }));
      await quote(large.id).expect(200);
      await accept(large.id).expect(200);
      const deposit = await paid(large.id, 'deposit');
      expect(deposit.payment.amountHalalas).toBe(299_570);
      await capture(deposit.payment.id);
      const balance = await paid(large.id, 'balance');
      expect(balance.payment.amountHalalas).toBe(698_997);
      await capture(balance.payment.id);
      const orderId = await orderOf(large.id);
      await http()
        .post(`/v1/admin/orders/${orderId}/start-preparing`)
        .set('Authorization', as(admin))
        .send({ slaughteredAt: new Date(clock.now().getTime() - 60_000) })
        .expect(200);
      for (const to of ['ready', 'picked_up', 'out_for_delivery'])
        await http()
          .post(`/v1/admin/orders/${orderId}/transition`)
          .set('Authorization', as(admin))
          .send({ to })
          .expect(200);
      const tooMuch = await http()
        .post(`/v1/admin/orders/${orderId}/cancel`)
        .set('Authorization', as(admin))
        .send({
          reason: 'تلف أثناء التوصيل',
          refundTo: 'card',
          refundHalalas: 998_568,
        })
        .expect(422);
      expect(tooMuch.body).toMatchObject({ code: 'REFUND_EXCEEDS_PAID' });
      const before = await payDayBooked();
      const done = followed(orderId);
      await http()
        .post(`/v1/admin/orders/${orderId}/cancel`)
        .set('Authorization', as(admin))
        .send({
          reason: 'تلف أثناء التوصيل',
          refundTo: 'card',
          refundHalalas: 500_000,
        })
        .expect(200);
      const refunds = await prisma.orderRefund.findMany({
        where: { orderId },
        select: { amountHalalas: true, paymentId: true },
      });
      expect(refunds).toEqual([
        { amountHalalas: 500_000n, paymentId: balance.payment.id },
      ]);
      expect((await adminOrder(orderId)).refundableHalalas).toBe(498_567);
      await done;
      expect((await customerGet(large.id)).status).toBe('cancelled');
      expect(await payDayBooked()).toBe(before);
    });

    it('ends Ex A as cancelled when its order is returned after a failed delivery, then refunds 211,750 and 90,750 to the card', async () => {
      // On the stale day: a returned order keeps its carcasses, and the pay day is near its limit.
      const detail = await fullyPaidExA(staleDay);
      const booked = async () =>
        (
          await prisma.occasionDayBooking.findUnique({
            where: { date: new Date(`${staleDay}T00:00:00.000Z`) },
          })
        )?.carcasses ?? 0;
      const orderId = await orderOf(detail.id);
      const payments = await prisma.payment.findMany({
        where: { orderId },
        select: { id: true, occasionPart: true },
      });
      const idOf = (part: string) =>
        payments.find((p) => p.occasionPart === part)?.id;
      await http()
        .post(`/v1/admin/orders/${orderId}/start-preparing`)
        .set('Authorization', as(admin))
        .send({ slaughteredAt: new Date(clock.now().getTime() - 60_000) })
        .expect(200);
      for (const to of ['ready', 'picked_up', 'out_for_delivery'])
        await http()
          .post(`/v1/admin/orders/${orderId}/transition`)
          .set('Authorization', as(admin))
          .send({ to })
          .expect(200);
      await http()
        .post(`/v1/admin/orders/${orderId}/transition`)
        .set('Authorization', as(admin))
        .send({ to: 'delivery_failed' })
        .expect(200);
      expect((await customerGet(detail.id)).status).toBe('scheduled');
      const before = await booked();
      const done = followed(orderId);
      await http()
        .post(`/v1/admin/orders/${orderId}/transition`)
        .set('Authorization', as(admin))
        .send({ to: 'returned' })
        .expect(200);
      await done;
      expect(await customerGet(detail.id)).toMatchObject({
        status: 'cancelled',
        cancelledBy: 'admin',
      });
      // The event day has passed: the carcasses stay counted.
      expect(await booked()).toBe(before);
      expect((await adminOrder(orderId)).refundableHalalas).toBe(302_500);
      const key = randomUUID();
      const refund = () =>
        http()
          .post(`/v1/admin/orders/${orderId}/refund`)
          .set('Authorization', as(admin))
          .set('Idempotency-Key', key)
          .send({ reason: 'رجع الطلب بعد تعذّر التسليم', refundTo: 'card' });
      await refund().expect(200);
      await refund().expect(200);
      const refunds = await prisma.orderRefund.findMany({
        where: { orderId },
        orderBy: { amountHalalas: 'desc' },
        select: { amountHalalas: true, destination: true, paymentId: true },
      });
      expect(refunds).toEqual([
        {
          amountHalalas: 211_750n,
          destination: 'original',
          paymentId: idOf('balance'),
        },
        {
          amountHalalas: 90_750n,
          destination: 'original',
          paymentId: idOf('deposit'),
        },
      ]);
      expect((await adminOrder(orderId)).refundableHalalas).toBe(0);
      expect((await customerGet(detail.id)).status).toBe('cancelled');
    });

    it('takes Ex C, 3 goats cooked «مندي», at 290,500: a 25% deposit of 72,625 and its balance of 217,875 in cash', async () => {
      const GOAT = 90_000; // 85,000 the size + 5,000 the cut, a carcass
      const MANDI = 6_000; // the cook option's extra, a carcass
      const CARCASSES = 3;
      const SERVICES = 0;
      const DELIVERY = 2_500;
      // 3 × (90,000 + 6,000) + 0 + 2,500 = 290,500
      const TOTAL = CARCASSES * (GOAT + MANDI) + SERVICES + DELIVERY;
      const VAT = 37_891; // 290,500 × 15 / 115 = 37,891.3, half up
      const DEPOSIT = 72_625; // 25% of 290,500
      const BALANCE = 217_875; // 290,500 − 72,625
      expect([TOTAL, DEPOSIT + BALANCE]).toEqual([290_500, 290_500]);
      const suffix = randomUUID().slice(0, 8);
      mandiId = (
        await prisma.dish.create({
          data: {
            nameAr: 'مندي',
            nameEn: 'Mandi',
            servesPeople: 8,
            costHalalas: 3_000,
          },
        })
      ).id;
      kitchenId = (
        await prisma.kitchen.create({
          data: {
            nameAr: `مطبخ المناسبات ${suffix}`,
            nameEn: `Occasions kitchen ${suffix}`,
            city: 'الرياض',
            address: 'حي الملقا، الرياض',
            latitude: 24.8,
            longitude: 46.6,
            dailyCapacity: 50,
            dishes: { create: { dishId: mandiId } },
          },
        })
      ).id;
      await prisma.productCookOption.create({
        data: {
          productId: productC,
          dishId: mandiId,
          extraPriceHalalas: MANDI,
        },
      });
      await setFeature('kitchens', true);
      await http()
        .put('/v1/admin/occasions/settings')
        .set('Authorization', as(admin))
        .send(
          settingsBody({
            depositPct: 25,
            productIds: [productA, productB, productC],
          }),
        )
        .expect(200);
      try {
        const line = {
          productId: productC,
          sizeId: sizeC,
          quantity: CARCASSES,
          cuttingStyleId: options.cuttingStyleId,
        };
        const unknownDish = await create(
          exA({
            notes: null,
            eventDate: payDay,
            lines: [
              { ...line, cookDishId: mandiId },
              { ...line, cookDishId: randomUUID() },
            ],
          }),
        ).expect(422);
        expect(unknownDish.body).toMatchObject({
          code: 'COOK_OPTION_INVALID',
          details: { lineIndex: 1 },
        });
        const detail = (await created(
          exA({
            notes: null,
            eventDate: payDay,
            lines: [{ ...line, cookDishId: mandiId }],
          }),
        )) as Detail & {
          lines: {
            unitPriceHalalas: number;
            cookExtraHalalas: number;
            cookDish: {
              id: string;
              name: { ar: string };
              extraHalalas: number;
            } | null;
          }[];
        };
        expect(detail).toMatchObject({
          quotedHalalas: TOTAL,
          vatHalalas: VAT,
          depositHalalas: DEPOSIT,
          balanceHalalas: BALANCE,
        });
        expect(detail.lines[0]).toMatchObject({
          unitPriceHalalas: GOAT,
          cookExtraHalalas: CARCASSES * MANDI,
          cookDish: { id: mandiId, name: { ar: 'مندي' }, extraHalalas: MANDI },
        });
        await accept(detail.id).expect(200);
        const early = await http()
          .post(`/v1/customer/occasions/${detail.id}/balance-cod`)
          .set('Authorization', as(customer))
          .expect(409);
        expect(early.body).toMatchObject({
          code: 'OCCASION_ACTION_NOT_ALLOWED',
        });
        const deposit = await paid(detail.id, 'deposit');
        expect(deposit.payment.amountHalalas).toBe(DEPOSIT);
        await capture(deposit.payment.id);
        const cod = await http()
          .post(`/v1/customer/occasions/${detail.id}/balance-cod`)
          .set('Authorization', as(customer))
          .expect(200);
        expect(cod.body).toMatchObject({
          status: 'scheduled',
          balanceMethod: 'cod',
        });
        const orderId = await orderOf(detail.id);
        expect(await adminOrder(orderId)).toMatchObject({
          totalHalalas: TOTAL,
          paidHalalas: DEPOSIT,
          cashToCollectHalalas: BALANCE,
        });
        const items = await prisma.orderItem.findMany({
          where: { orderId },
          select: {
            quantity: true,
            unitPriceHalalas: true,
            cookDishId: true,
            snapshot: true,
          },
        });
        expect(items).toEqual([
          expect.objectContaining({
            quantity: CARCASSES,
            cookDishId: mandiId,
            snapshot: expect.objectContaining({
              cook: expect.objectContaining({ id: mandiId }) as unknown,
            }) as unknown,
          }),
        ]);
        expect(Number(items[0]?.unitPriceHalalas)).toBe(GOAT + MANDI);
      } finally {
        await setFeature('kitchens', false);
        await http()
          .put('/v1/admin/occasions/settings')
          .set('Authorization', as(admin))
          .send(settingsBody())
          .expect(200);
      }
    });

    it('cancels an unpaid balance attempt at once for a new one with another method, and refunds it whole when it is captured after the other was paid (#959)', async () => {
      const detail = await acceptedExA(staleDay);
      await capture((await paid(detail.id, 'deposit')).payment.id);
      const stale = await paid(detail.id, 'balance');
      const next = (
        await pay(detail.id, { part: 'balance', method: 'card' }).expect(200)
      ).body as Paid;
      expect(next.payment.id).not.toBe(stale.payment.id);
      expect(next.payment.nextAction).not.toBeNull();
      expect(
        (await prisma.payment.findUnique({ where: { id: stale.payment.id } }))
          ?.status,
      ).toBe('cancelled');
      await capture(next.payment.id);
      await capture(stale.payment.id);
      await expectPaidOnceWithLateRefund(detail.id, stale.payment.id, 211_750);
      const orderId = await orderOf(detail.id);
      expect(await adminOrder(orderId)).toMatchObject({
        totalHalalas: 302_500,
        paidHalalas: 302_500,
        cashToCollectHalalas: 0,
      });
      expect(
        (await prisma.order.findUnique({ where: { id: orderId } }))?.codHalalas,
      ).toBe(0n);
    });

    it('cancels an unpaid balance attempt for balance-cod (PAYMENT_IN_PROGRESS while the provider cannot be asked), and refunds it whole when it is captured after: the balance stays in cash', async () => {
      const detail = await acceptedExA(staleDay);
      await capture((await paid(detail.id, 'deposit')).payment.id);
      const stale = await paid(detail.id, 'balance');
      fake.failStatus = true;
      try {
        const inProgress = await http()
          .post(`/v1/customer/occasions/${detail.id}/balance-cod`)
          .set('Authorization', as(customer))
          .expect(409);
        expect(inProgress.body).toMatchObject({
          code: 'PAYMENT_IN_PROGRESS',
          details: { paymentId: stale.payment.id },
        });
      } finally {
        fake.failStatus = false;
      }
      await http()
        .post(`/v1/customer/occasions/${detail.id}/balance-cod`)
        .set('Authorization', as(customer))
        .expect(200);
      expect(
        (await prisma.payment.findUnique({ where: { id: stale.payment.id } }))
          ?.status,
      ).toBe('cancelled');
      await capture(stale.payment.id);
      await expectPaidOnceWithLateRefund(detail.id, stale.payment.id, 211_750);
      const orderId = await orderOf(detail.id);
      expect(await adminOrder(orderId)).toMatchObject({
        totalHalalas: 302_500,
        paidHalalas: 90_750,
        cashToCollectHalalas: 211_750,
      });
      expect(
        (await prisma.order.findUnique({ where: { id: orderId } }))?.codHalalas,
      ).toBe(211_750n);
      expect(await customerGet(detail.id)).toMatchObject({
        status: 'scheduled',
        balanceMethod: 'cod',
        paidHalalas: 90_750,
        balanceStatus: 'cod',
      });
    });

    /** The request moved on once, and the late payment has its capture, its whole refund and both ledger rows. */
    async function expectPaidOnceWithLateRefund(
      requestId: string,
      latePaymentId: string,
      amount: number,
    ): Promise<void> {
      const stored = await prisma.occasionRequest.findUniqueOrThrow({
        where: { id: requestId },
        select: { status: true, events: { select: { kind: true } } },
      });
      expect(stored.status).toBe('scheduled');
      expect(
        stored.events.filter((e) =>
          ['balance_paid', 'balance_cod', 'paid_full'].includes(e.kind),
        ),
      ).toHaveLength(1);
      expect(
        await prisma.refund.findUnique({ where: { paymentId: latePaymentId } }),
      ).toMatchObject({
        reason: 'late_capture',
        status: 'refunded',
        amountHalalas: BigInt(amount),
      });
      const ledger = await prisma.paymentLedgerEntry.findMany({
        where: { paymentId: latePaymentId },
        orderBy: { createdAt: 'asc' },
        select: { kind: true, amountHalalas: true },
      });
      expect(ledger).toEqual([
        { kind: 'capture', amountHalalas: BigInt(amount) },
        { kind: 'refund', amountHalalas: BigInt(amount) },
      ]);
    }

    it('refuses DAY_FULL before any charge, PAYMENT_IN_PROGRESS on a second attempt, and another customer’s request', async () => {
      const full = await acceptedExA();
      const day = new Date(`${payDay}T00:00:00.000Z`);
      const booked = await payDayBooked();
      await prisma.occasionDayBooking.upsert({
        where: { date: day },
        create: { date: day, carcasses: 19 },
        update: { carcasses: 19 },
      });
      try {
        const refused = await pay(full.id, {
          part: 'deposit',
          method: 'mada',
        }).expect(409);
        expect(refused.body).toMatchObject({ code: 'DAY_FULL' });
        expect(
          await prisma.payment.count({
            where: { order: { occasionRequestId: full.id } },
          }),
        ).toBe(0);
      } finally {
        await prisma.occasionDayBooking.update({
          where: { date: day },
          data: { carcasses: booked },
        });
      }
      const detail = await acceptedExA();
      const first = await paid(detail.id, 'deposit');
      // The customer left the page unpaid (#959): another key starts a new attempt, the
      // same part and method or not, and cancels the old one once the provider says so.
      const again = await paid(detail.id, 'deposit');
      expect(again.payment.id).not.toBe(first.payment.id);
      expect(again.payment.nextAction).not.toBeNull();
      const whole = (
        await pay(detail.id, { part: 'full', method: 'card' }).expect(200)
      ).body as Paid;
      expect(whole.payment).toMatchObject({
        amountHalalas: 302_500,
        status: 'initiated',
      });
      expect(
        await prisma.payment.findMany({
          where: { id: { in: [first.payment.id, again.payment.id] } },
          select: { status: true },
        }),
      ).toEqual([{ status: 'cancelled' }, { status: 'cancelled' }]);
      // The provider can't be asked: the same part and method gets its attempt back,
      // another one waits for it.
      fake.failStatus = true;
      try {
        const reused = (
          await pay(detail.id, { part: 'full', method: 'card' }).expect(200)
        ).body as Paid;
        expect(reused.payment.id).toBe(whole.payment.id);
        const twice = await pay(detail.id, {
          part: 'deposit',
          method: 'mada',
        }).expect(409);
        expect(twice.body).toMatchObject({
          code: 'PAYMENT_IN_PROGRESS',
          details: { paymentId: whole.payment.id },
        });
      } finally {
        fake.failStatus = false;
      }
      await pay(
        detail.id,
        { part: 'deposit', method: 'mada' },
        randomUUID(),
        other,
      ).expect(404);
      const invalid = await pay(detail.id, {
        part: 'all',
        method: 'mada',
      }).expect(400);
      expect(invalid.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    });

    it('expires an accepted quote whose order waits unpaid, cancelling the order and giving its carcasses back', async () => {
      const detail = await acceptedExA();
      await paid(detail.id, 'deposit');
      const orderId = await orderOf(detail.id);
      const before = await payDayBooked();
      await prisma.occasionRequest.update({
        where: { id: detail.id },
        data: { quoteExpiresAt: new Date(clock.now().getTime() - 1_000) },
      });
      // The attempt is under 15 minutes old: the order waits for it.
      await app.get(ExpireOccasionQuotesUseCase).execute();
      expect((await customerGet(detail.id)).status).toBe('accepted');
      await prisma.payment.updateMany({
        where: { orderId },
        data: { createdAt: new Date(clock.now().getTime() - 16 * 60_000) },
      });
      const done = followed(orderId);
      await app.get(ExpireOccasionQuotesUseCase).execute();
      expect((await customerGet(detail.id)).status).toBe('expired');
      expect((await adminOrder(orderId)).status).toBe('cancelled');
      await done;
      expect(await payDayBooked()).toBe(before - 2);
      expect(await notices(detail.id, 'occasion_expired')).toBe(1);
    });

    describe('retry and replay (#122 B2/OCC-50)', () => {
      const staleDayBooked = async () =>
        (
          await prisma.occasionDayBooking.findUnique({
            where: { date: new Date(`${staleDay}T00:00:00.000Z`) },
          })
        )?.carcasses ?? 0;

      it('retries an abandoned deposit 21 minutes later on the same order, cancelling the old attempt (OCC-41)', async () => {
        const detail = await acceptedExA(staleDay);
        const first = await paid(detail.id, 'deposit');
        const orderId = await orderOf(detail.id);
        const booked = await staleDayBooked();
        const order = await prisma.order.findUniqueOrThrow({
          where: { id: orderId },
          select: { vendorId: true },
        });
        clock.advanceSeconds(16 * 60);
        await app.get(ExpireOrderUseCase).execute(orderId);
        await app
          .get(ExpireOrdersForDayUseCase)
          .execute(order.vendorId, staleDay);
        expect(
          (await prisma.order.findUniqueOrThrow({ where: { id: orderId } }))
            .status,
        ).toBe('pending_payment');
        expect((await customerGet(detail.id)).status).toBe('accepted');
        expect(await staleDayBooked()).toBe(booked);
        expect(
          (await prisma.payment.findUnique({ where: { id: first.payment.id } }))
            ?.status,
        ).toBe('initiated');

        clock.advanceSeconds(5 * 60);
        const retry = await paid(detail.id, 'deposit');
        expect(retry.payment.id).not.toBe(first.payment.id);
        expect(await orderOf(detail.id)).toBe(orderId);
        const rows = await prisma.payment.findMany({
          where: { orderId },
          select: { id: true, status: true },
        });
        expect(rows).toHaveLength(2);
        expect(rows).toEqual(
          expect.arrayContaining([
            { id: first.payment.id, status: 'cancelled' },
            { id: retry.payment.id, status: 'initiated' },
          ]),
        );
        expect(await staleDayBooked()).toBe(booked);

        const card = (
          await pay(detail.id, { part: 'deposit', method: 'card' }).expect(200)
        ).body as Paid;
        expect(card.payment.id).not.toBe(retry.payment.id);
        expect(await prisma.payment.count({ where: { orderId } })).toBe(3);
        expect(
          (await prisma.payment.findUnique({ where: { id: retry.payment.id } }))
            ?.status,
        ).toBe('cancelled');
      });

      it('answers a replay of the same Idempotency-Key with the stored response, without the provider (OCC-50)', async () => {
        const detail = await acceptedExA(staleDay);
        const key = randomUUID();
        const body = { part: 'deposit', method: 'mada' };
        const before = fake.calls.length;
        const first = await pay(detail.id, body, key).expect(200);
        const firstPay = first.body as Paid;
        expect(firstPay.payment.nextAction).not.toBeNull();
        const afterFirst = fake.calls.length;
        expect(
          fake.calls
            .slice(before)
            .filter(
              (c) =>
                c.operation === 'create' && c.paymentId === firstPay.payment.id,
            ),
        ).toHaveLength(1);

        const replay = await pay(detail.id, body, key).expect(200);
        expect(replay.body).toEqual(first.body);
        expect(fake.calls.length).toBe(afterFirst);
        expect(
          await prisma.payment.count({
            where: { order: { occasionRequestId: detail.id } },
          }),
        ).toBe(1);
      });
    });

    describe('pickup and cooking (#122 B1/B3)', () => {
      it('takes Ex A for pickup at 300,000, the order storing no window and answering the request’s: deposit 90,000, balance 210,000, then collected and fulfilled', async () => {
        const detail = await created(
          exA({
            notes: null,
            eventDate: staleDay,
            fulfilment: 'pickup',
            addressId: undefined,
          }),
        );
        expect(detail).toMatchObject({
          quotedHalalas: 300_000,
          vatHalalas: 39_130, // 300,000 × 15 / 115 = 39,130.4
          depositHalalas: 90_000,
          balanceHalalas: 210_000,
        });
        await accept(detail.id).expect(200);
        const deposit = await paid(detail.id, 'deposit');
        expect(deposit.payment.amountHalalas).toBe(90_000);
        await capture(deposit.payment.id);
        const balance = await paid(detail.id, 'balance');
        expect(balance.payment.amountHalalas).toBe(210_000);
        await capture(balance.payment.id);
        const orderId = await orderOf(detail.id);
        expect(
          await prisma.order.findUnique({
            where: { id: orderId },
            select: { windowStart: true, windowEnd: true },
          }),
        ).toEqual({ windowStart: null, windowEnd: null });
        const order = (await adminOrder(orderId)) as AdminOrder & {
          window: unknown;
          pickupPoint: unknown;
        };
        expect(order).toMatchObject({
          totalHalalas: 300_000,
          paidHalalas: 300_000,
          status: 'confirmed',
          window: { start: '12:00', end: '14:00' },
        });
        expect(order.window).toEqual((detail as { window?: unknown }).window);
        expect(order.pickupPoint).not.toBeNull();
        const mine = await http()
          .get(`/v1/customer/orders/${orderId}`)
          .set('Authorization', as(customer))
          .expect(200);
        expect((mine.body as { window: unknown }).window).toEqual({
          start: '12:00',
          end: '14:00',
        });
        await http()
          .post(`/v1/admin/orders/${orderId}/start-preparing`)
          .set('Authorization', as(admin))
          .send({ slaughteredAt: new Date(clock.now().getTime() - 60_000) })
          .expect(200);
        await http()
          .post(`/v1/admin/orders/${orderId}/transition`)
          .set('Authorization', as(admin))
          .send({ to: 'ready' })
          .expect(200);
        const done = followed(orderId);
        await http()
          .post(`/v1/admin/orders/${orderId}/transition`)
          .set('Authorization', as(admin))
          .send({ to: 'collected' })
          .expect(200);
        await done;
        expect((await customerGet(detail.id)).status).toBe('fulfilled');
      });

      it('quotes Ex C’s cooked line on the real cook option, and refuses it for pickup with FULFILMENT_NOT_SUPPORTED', async () => {
        // Ex C above made «مندي» product C's cook option (removed after the suite).
        if (mandiId === null) throw new Error('Ex C did not run');
        await setFeature('kitchens', true);
        await http()
          .put('/v1/admin/occasions/settings')
          .set('Authorization', as(admin))
          .send(
            settingsBody({
              depositPct: 25,
              productIds: [productA, productB, productC],
            }),
          )
          .expect(200);
        try {
          const body = exA({
            notes: null,
            eventDate: staleDay,
            lines: [
              {
                productId: productC,
                sizeId: sizeC,
                quantity: 3,
                cuttingStyleId: options.cuttingStyleId,
                cookDishId: mandiId,
              },
            ],
          });
          const detail = (await created(body)) as Detail & {
            lines: { cookExtraHalalas: number; totalHalalas: number }[];
          };
          expect(detail).toMatchObject({
            quotedHalalas: 290_500,
            vatHalalas: 37_891,
            depositHalalas: 72_625,
            balanceHalalas: 217_875,
          });
          expect(detail.lines).toEqual([
            expect.objectContaining({
              unitPriceHalalas: 90_000,
              cookExtraHalalas: 18_000,
              totalHalalas: 288_000,
            }),
          ]);
          await accept(detail.id).expect(200);
          await capture((await paid(detail.id, 'deposit')).payment.id);
          await http()
            .post(`/v1/customer/occasions/${detail.id}/balance-cod`)
            .set('Authorization', as(customer))
            .expect(200);
          const order = (await adminOrder(
            await orderOf(detail.id),
          )) as AdminOrder & {
            vatHalalas: number;
            items: { cook: { id: string } | null }[];
          };
          expect(order).toMatchObject({
            totalHalalas: 290_500,
            vatHalalas: 37_891,
            paidHalalas: 72_625,
            cashToCollectHalalas: 217_875,
          });
          expect(order.items).toEqual([
            expect.objectContaining({
              cook: expect.objectContaining({ id: mandiId }) as unknown,
            }),
          ]);
          const pickup = await create({
            ...body,
            fulfilment: 'pickup',
            addressId: undefined,
          }).expect(422);
          expect(pickup.body).toMatchObject({
            code: 'FULFILMENT_NOT_SUPPORTED',
          });
        } finally {
          await setFeature('kitchens', false);
          await http()
            .put('/v1/admin/occasions/settings')
            .set('Authorization', as(admin))
            .send(settingsBody())
            .expect(200);
        }
      });

      it('refunds a deposit captured after the admin rejected the request whole, to the card, once: nothing paid, carcasses back', async () => {
        const DEPOSIT = 90_750;
        const booked = async () =>
          (
            await prisma.occasionDayBooking.findUnique({
              where: { date: new Date(`${staleDay}T00:00:00.000Z`) },
            })
          )?.carcasses ?? 0;
        const before = await booked();
        const detail = await acceptedExA(staleDay);
        const deposit = await paid(detail.id, 'deposit');
        expect(deposit.payment).toMatchObject({
          status: 'initiated',
          amountHalalas: DEPOSIT,
        });
        const orderId = await orderOf(detail.id);
        expect((await adminOrder(orderId)).status).toBe('pending_payment');
        expect(await booked()).toBe(before + 2);
        const done = followed(orderId);
        await http()
          .post(`/v1/admin/occasions/${detail.id}/reject`)
          .set('Authorization', as(admin))
          .send({ reason: 'لا يتوفر العدد' })
          .expect(200);
        expect(await adminGet(detail.id)).toMatchObject({
          status: 'cancelled',
          cancelledBy: 'admin',
        });
        expect((await adminOrder(orderId)).status).toBe('cancelled');
        await done;
        expect(await booked()).toBe(before);

        const callback = fake.resolve(deposit.payment.id, 'captured');
        if (callback === null) throw new Error('Missing fake session');
        const send = () =>
          http()
            .post('/v1/webhooks/payments/fake')
            .set('Content-Type', 'application/json')
            .set(
              'x-fake-payment-signature',
              callback.headers['x-fake-payment-signature'],
            )
            .send(callback.rawBody.toString('utf8'))
            .expect(200);
        await send();
        const state = async () => ({
          payment: await prisma.payment.findUnique({
            where: { id: deposit.payment.id },
            select: { status: true },
          }),
          refund: await prisma.refund.findUnique({
            where: { paymentId: deposit.payment.id },
            select: { reason: true, status: true, amountHalalas: true },
          }),
          orderRefunds: await prisma.orderRefund.count({ where: { orderId } }),
          ledger: await prisma.paymentLedgerEntry.findMany({
            where: { paymentId: deposit.payment.id },
            orderBy: { createdAt: 'asc' },
            select: { kind: true, amountHalalas: true },
          }),
          request: (await customerGet(detail.id)) as Paid['occasion'],
          order: await adminOrder(orderId),
          booked: await booked(),
        });
        const after = await state();
        expect(after.refund).toEqual({
          reason: 'late_capture',
          status: 'refunded',
          amountHalalas: BigInt(DEPOSIT),
        });
        expect(after.ledger).toEqual([
          { kind: 'capture', amountHalalas: BigInt(DEPOSIT) },
          { kind: 'refund', amountHalalas: BigInt(DEPOSIT) },
        ]);
        expect(after.request).toMatchObject({
          status: 'cancelled',
          paidHalalas: 0,
        });
        expect(after.order).toMatchObject({
          status: 'cancelled',
          paidHalalas: 0,
          refundableHalalas: 0,
        });
        // A late capture is refunded by the payments module (`refunds`), not as an order refund (as in order-money-regression).
        expect(after.orderRefunds).toBe(0);
        expect(after.booked).toBe(before);
        await send();
        expect(await state()).toEqual(after);
      });
    });
    describe('QA P-1 a cancelled attempt captured later', () => {
      /** Posts one captured callback twice: the replay must change nothing. */
      async function captureAndReplay(paymentId: string): Promise<void> {
        const callback = fake.resolve(paymentId, 'captured');
        if (callback === null) throw new Error('Missing fake session');
        const post = () =>
          http()
            .post('/v1/webhooks/payments/fake')
            .set('Content-Type', 'application/json')
            .set(
              'x-fake-payment-signature',
              callback.headers['x-fake-payment-signature'],
            )
            .send(callback.rawBody.toString('utf8'))
            .expect(200);
        await post();
        const once = await moneyOf(paymentId);
        await post();
        expect(await moneyOf(paymentId)).toEqual(once);
      }
      const moneyOf = async (paymentId: string) => {
        const payment = await prisma.payment.findUniqueOrThrow({
          where: { id: paymentId },
          select: { status: true, orderId: true },
        });
        return {
          status: payment.status,
          refund: await prisma.refund.findUnique({
            where: { paymentId },
            select: { status: true, amountHalalas: true },
          }),
          ledger: await prisma.paymentLedgerEntry.count({
            where: { payment: { orderId: payment.orderId } },
          }),
          order: await prisma.order.findUniqueOrThrow({
            where: { id: payment.orderId ?? '' },
            select: { status: true },
          }),
        };
      };

      it.each(['the stale deposit first', 'the full first'])(
        'refunds whole a stale deposit captured after a full attempt replaced it (%s), keeping the full',
        async (order) => {
          const detail = await acceptedExA(staleDay);
          const stale = await paid(detail.id, 'deposit');
          expect(stale.payment.amountHalalas).toBe(90_750);
          // 10m05s old: past the attempt window.
          await prisma.payment.update({
            where: { id: stale.payment.id },
            data: { createdAt: new Date(clock.now().getTime() - 605_000) },
          });
          const full = (
            await pay(detail.id, { part: 'full', method: 'card' }).expect(200)
          ).body as Paid;
          expect(full.payment).toMatchObject({
            status: 'initiated',
            amountHalalas: 302_500,
          });
          expect(
            (
              await prisma.payment.findUniqueOrThrow({
                where: { id: stale.payment.id },
              })
            ).status,
          ).toBe('cancelled');

          const ids =
            order === 'the full first'
              ? [full.payment.id, stale.payment.id]
              : [stale.payment.id, full.payment.id];
          for (const id of ids) await captureAndReplay(id);

          const orderId = await orderOf(detail.id);
          const payments = await prisma.payment.findMany({
            where: { orderId },
            select: { id: true, status: true, method: true },
          });
          expect(payments).toEqual(
            expect.arrayContaining([
              { id: stale.payment.id, status: 'refunded', method: 'mada' },
              { id: full.payment.id, status: 'captured', method: 'card' },
            ]),
          );
          expect(payments).toHaveLength(2);
          // Refunded to the same card: the late refund belongs to that payment.
          expect(
            await prisma.refund.findMany({
              where: { payment: { orderId } },
              select: {
                paymentId: true,
                reason: true,
                status: true,
                amountHalalas: true,
              },
            }),
          ).toEqual([
            {
              paymentId: stale.payment.id,
              reason: 'late_capture',
              status: 'refunded',
              amountHalalas: 90_750n,
            },
          ]);
          const ledger = await prisma.paymentLedgerEntry.findMany({
            where: { payment: { orderId } },
            select: { paymentId: true, kind: true, amountHalalas: true },
          });
          expect(ledger).toEqual(
            expect.arrayContaining([
              {
                paymentId: stale.payment.id,
                kind: 'capture',
                amountHalalas: 90_750n,
              },
              {
                paymentId: stale.payment.id,
                kind: 'refund',
                amountHalalas: 90_750n,
              },
              {
                paymentId: full.payment.id,
                kind: 'capture',
                amountHalalas: 302_500n,
              },
            ]),
          );
          expect(ledger).toHaveLength(3);
          const net = ledger.reduce(
            (sum, row) =>
              row.kind === 'capture'
                ? sum + row.amountHalalas
                : sum - row.amountHalalas,
            0n,
          );
          expect(net).toBe(302_500n);
          expect(await customerGet(detail.id)).toMatchObject({
            status: 'scheduled',
            paidHalalas: 302_500,
          });
          expect(await adminOrder(orderId)).toMatchObject({
            status: 'confirmed',
            totalHalalas: 302_500,
            paidHalalas: 302_500,
          });
        },
      );
    });
    describe('QA P-2 P-3 P-4 P-8', () => {
      /** The day these tests book on (the pay and stale days are near their limit), restored after. */
      let qaDay: string;
      let savedQaDayBooking: { date: Date; carcasses: number } | null = null;
      const qaDate = () => new Date(`${qaDay}T00:00:00.000Z`);
      type Money = Paid['occasion'] & {
        balanceDueAt: string | null;
        payments: { part: string; status: string; method: string | null }[];
      };
      const move = (orderId: string, to: string, note?: string) =>
        http()
          .post(`/v1/admin/orders/${orderId}/transition`)
          .set('Authorization', as(admin))
          .send(note === undefined ? { to } : { to, note })
          .expect(200);
      /** Prepares the order and takes it out for delivery. */
      const outForDelivery = async (orderId: string) => {
        await http()
          .post(`/v1/admin/orders/${orderId}/start-preparing`)
          .set('Authorization', as(admin))
          .send({ slaughteredAt: new Date(clock.now().getTime() - 60_000) })
          .expect(200);
        for (const to of ['ready', 'picked_up', 'out_for_delivery'])
          await move(orderId, to);
      };
      const queue = async (q: string) =>
        (
          (
            await http()
              .get('/v1/admin/occasions')
              .query({ q, limit: 50 })
              .set('Authorization', as(admin))
              .expect(200)
          ).body as { items: { id: string }[] }
        ).items.map((row) => row.id);

      beforeAll(async () => {
        qaDay = RiyadhCalendar.addDays(earliest, 7);
        savedQaDayBooking = await prisma.occasionDayBooking.findUnique({
          where: { date: qaDate() },
        });
      });
      afterAll(async () => {
        if (savedQaDayBooking === null)
          await prisma.occasionDayBooking.deleteMany({
            where: { date: qaDate() },
          });
        else
          await prisma.occasionDayBooking.update({
            where: { date: qaDate() },
            data: { carcasses: savedQaDayBooking.carcasses },
          });
      });

      it('P-2 P-3: carries the admin’s cancel reason of Ex B in ready to the request, and finds it by its order number', async () => {
        const large = await created(exB({ notes: null, eventDate: qaDay }));
        await quote(large.id).expect(200);
        await accept(large.id).expect(200);
        await capture((await paid(large.id, 'deposit')).payment.id);
        await capture((await paid(large.id, 'balance')).payment.id);
        const orderId = await orderOf(large.id);
        await http()
          .post(`/v1/admin/orders/${orderId}/start-preparing`)
          .set('Authorization', as(admin))
          .send({ slaughteredAt: new Date(clock.now().getTime() - 60_000) })
          .expect(200);
        await move(orderId, 'ready');
        const done = followed(orderId);
        await http()
          .post(`/v1/admin/orders/${orderId}/cancel`)
          .set('Authorization', as(admin))
          .send({
            reason: 'تعذر التسليم',
            refundTo: 'card',
            refundHalalas: 500_000,
          })
          .expect(200);
        await done;
        const ended = {
          status: 'cancelled',
          cancelledBy: 'admin',
          cancelReason: 'تعذر التسليم',
        };
        expect(await customerGet(large.id)).toMatchObject(ended);
        const detail = await adminGet(large.id);
        expect(detail).toMatchObject(ended);
        expect(detail.timeline.at(-1)).toMatchObject({
          kind: 'cancelled',
          note: 'تعذر التسليم',
        });
        const { number } = await prisma.order.findUniqueOrThrow({
          where: { id: orderId },
          select: { number: true },
        });
        expect(await queue(number)).toContain(large.id);
        expect(await queue(number.toLowerCase())).toContain(large.id);
        expect(await queue(number.slice(-4))).toContain(large.id);
        expect(await queue(`${number}9`)).not.toContain(large.id);
      });

      it('P-2: carries a returned order’s note to the request, as the admin’s', async () => {
        const detail = await fullyPaidExA(qaDay);
        const orderId = await orderOf(detail.id);
        await outForDelivery(orderId);
        await move(orderId, 'delivery_failed');
        const done = followed(orderId);
        await move(orderId, 'returned', 'رفض العميل الاستلام');
        await done;
        expect(await customerGet(detail.id)).toMatchObject({
          status: 'cancelled',
          cancelledBy: 'admin',
          cancelReason: 'رفض العميل الاستلام',
        });
      });

      it('P-4: counts Ex A’s balance in cash as paid once the order is delivered, not before', async () => {
        const detail = await acceptedExA(qaDay);
        await capture((await paid(detail.id, 'deposit')).payment.id);
        await http()
          .post(`/v1/customer/occasions/${detail.id}/balance-cod`)
          .set('Authorization', as(customer))
          .expect(200);
        const orderId = await orderOf(detail.id);
        await outForDelivery(orderId);
        const before = (await customerGet(detail.id)) as Money;
        expect(before).toMatchObject({
          paidHalalas: 90_750,
          balanceStatus: 'cod',
        });
        const done = followed(orderId);
        await move(orderId, 'delivered');
        await done;
        expect((await adminOrder(orderId)).paidHalalas).toBe(302_500);
        const balance = {
          part: 'balance',
          status: 'paid',
          method: 'cod',
          amountHalalas: 211_750,
        };
        for (const read of [customerGet, adminGet]) {
          const after = (await read(detail.id)) as Money;
          expect(after).toMatchObject({
            status: 'fulfilled',
            paidHalalas: 302_500,
            balanceStatus: 'paid',
            balanceMethod: 'cod',
          });
          expect(after.payments[1]).toMatchObject(balance);
        }
      });

      it('P-8: shows no balance part, no balance status and no due time with a deposit of 100%', async () => {
        await http()
          .put('/v1/admin/occasions/settings')
          .set('Authorization', as(admin))
          .send(settingsBody({ depositPct: 100 }))
          .expect(200);
        try {
          const detail = await acceptedExA(qaDay);
          const before = (await customerGet(detail.id)) as Money;
          expect(before).toMatchObject({
            depositHalalas: 302_500,
            balanceHalalas: 0,
            balanceStatus: null,
            balanceDueAt: null,
          });
          expect(before.payments.map((p) => [p.part, p.status])).toEqual([
            ['deposit', 'due'],
          ]);
          await capture((await paid(detail.id, 'deposit')).payment.id);
          for (const read of [customerGet, adminGet]) {
            const after = (await read(detail.id)) as Money;
            expect(after).toMatchObject({
              status: 'scheduled',
              paidHalalas: 302_500,
              balanceStatus: null,
              balanceDueAt: null,
            });
            expect(after.payments.map((p) => [p.part, p.status])).toEqual([
              ['deposit', 'paid'],
            ]);
          }
        } finally {
          await http()
            .put('/v1/admin/occasions/settings')
            .set('Authorization', as(admin))
            .send(settingsBody())
            .expect(200);
        }
      });
    });
    describe('final QA OCC-F1 to OCC-F5', () => {
      /** The day these tests book on, restored after. */
      let fDay: string;
      let savedBooking: { date: Date; carcasses: number } | null = null;
      const fDate = () => new Date(`${fDay}T00:00:00.000Z`);
      type Parts = Paid['occasion'] & {
        payments: {
          part: string;
          status: string;
          method: string | null;
          refundedHalalas: number;
        }[];
        refunds: {
          amountHalalas: number;
          destination: string;
          status: string;
        }[];
      };
      /** Ex A accepted with a deposit attempt, expired by the job once the attempt is 16 minutes old. */
      const expiredWithOrder = async () => {
        const detail = await acceptedExA(fDay);
        await paid(detail.id, 'deposit');
        const orderId = await orderOf(detail.id);
        await prisma.occasionRequest.update({
          where: { id: detail.id },
          data: { quoteExpiresAt: new Date(clock.now().getTime() - 1_000) },
        });
        await prisma.payment.updateMany({
          where: { orderId },
          data: { createdAt: new Date(clock.now().getTime() - 16 * 60_000) },
        });
        const done = followed(orderId);
        await app.get(ExpireOccasionQuotesUseCase).execute();
        await done;
        expect(await customerGet(detail.id)).toMatchObject({
          status: 'expired',
          allowedActions: ['request_change', 'cancel'],
        });
        expect((await adminOrder(orderId)).status).toBe('cancelled');
        return { detail, orderId };
      };

      beforeAll(async () => {
        fDay = RiyadhCalendar.addDays(earliest, 8);
        savedBooking = await prisma.occasionDayBooking.findUnique({
          where: { date: fDate() },
        });
      });
      afterAll(async () => {
        if (savedBooking === null)
          await prisma.occasionDayBooking.deleteMany({
            where: { date: fDate() },
          });
        else
          await prisma.occasionDayBooking.update({
            where: { date: fDate() },
            data: { carcasses: savedBooking.carcasses },
          });
      });

      it('OCC-F1: changes or re-quotes an expired request whose order was cancelled at expiry, and pays it on a new order', async () => {
        const changed = await expiredWithOrder();
        const res = await http()
          .post(`/v1/customer/occasions/${changed.detail.id}/request-change`)
          .set('Authorization', as(customer))
          .send({ note: 'نبيها بعد أسبوع' })
          .expect(200);
        expect(res.body).toMatchObject({
          status: 'needs_quote',
          reviewReason: 'change_request',
        });
        await quote(changed.detail.id).expect(200);
        await accept(changed.detail.id).expect(200);
        // Two first payments at once after the new quote: one new order only.
        const answers = await Promise.all([
          pay(changed.detail.id, { part: 'deposit', method: 'mada' }),
          pay(changed.detail.id, { part: 'full', method: 'mada' }),
        ]);
        expect(answers.map((res) => res.status).sort()).toEqual([200, 409]);
        expect(answers.find((res) => res.status === 409)?.body).toMatchObject({
          code: 'PAYMENT_IN_PROGRESS',
        });
        const newOrder = await orderOf(changed.detail.id);
        expect(newOrder).not.toBe(changed.orderId);
        expect((await adminOrder(newOrder)).status).toBe('pending_payment');
        expect(
          await prisma.payment.count({ where: { orderId: newOrder } }),
        ).toBe(1);
        // The cancelled order keeps its link to the request.
        expect(
          await prisma.order.findMany({
            where: { occasionRequestId: changed.detail.id },
            orderBy: { createdAt: 'asc' },
            select: { id: true, status: true },
          }),
        ).toEqual([
          { id: changed.orderId, status: 'cancelled' },
          { id: newOrder, status: 'pending_payment' },
        ]);

        const requoted = await expiredWithOrder();
        expect((await adminGet(requoted.detail.id)).allowedActions).toEqual([
          'quote',
          'reject',
        ]);
        const quoted = await quote(requoted.detail.id).expect(200);
        expect(quoted.body).toMatchObject({ status: 'quoted' });
        expect(
          (
            await prisma.occasionRequest.findUniqueOrThrow({
              where: { id: requoted.detail.id },
              select: { orderId: true },
            })
          ).orderId,
        ).toBeNull();
      });

      it('OCC-F2: shows a deposit captured after the customer cancelled as refunded to the card, in refunds[]', async () => {
        const detail = await acceptedExA(fDay);
        const deposit = await paid(detail.id, 'deposit');
        const orderId = await orderOf(detail.id);
        const done = followed(orderId);
        await cancel(detail.id).expect(200);
        await done;
        await capture(deposit.payment.id);
        expect(
          await prisma.refund.findUnique({
            where: { paymentId: deposit.payment.id },
            select: { reason: true, status: true },
          }),
        ).toEqual({ reason: 'late_capture', status: 'refunded' });
        const after = (await customerGet(detail.id)) as Parts;
        expect(after).toMatchObject({ status: 'cancelled', paidHalalas: 0 });
        expect(after.payments[0]).toMatchObject({
          part: 'deposit',
          status: 'refunded',
          method: 'mada',
          amountHalalas: 90_750,
          refundedHalalas: 90_750,
        });
        expect(after.refunds).toEqual([
          expect.objectContaining({
            amountHalalas: 90_750,
            destination: 'original',
            status: 'succeeded',
          }),
        ]);
      });

      it('OCC-F3: answers the loser of two parallel first payments PAYMENT_IN_PROGRESS, with one order and one payment', async () => {
        const detail = await acceptedExA(fDay);
        const answers = await Promise.all([
          pay(detail.id, { part: 'deposit', method: 'mada' }),
          pay(detail.id, { part: 'full', method: 'mada' }),
        ]);
        const won = answers.find((res) => res.status === 200);
        const lost = answers.find((res) => res.status !== 200);
        expect(won).toBeDefined();
        expect(lost?.status).toBe(409);
        expect(lost?.body).toMatchObject({
          code: 'PAYMENT_IN_PROGRESS',
          details: { paymentId: (won?.body as Paid).payment.id },
        });
        const orderId = await orderOf(detail.id);
        expect(
          await prisma.order.count({ where: { occasionRequestId: detail.id } }),
        ).toBe(1);
        expect(await prisma.payment.count({ where: { orderId } })).toBe(1);
      });

      it('OCC-F4: gives a scheduled request the detail’s first action, cancel, in the list', async () => {
        const detail = await fullyPaidExA(fDay);
        const full = await customerGet(detail.id);
        expect(full).toMatchObject({ status: 'scheduled' });
        expect(full.allowedActions[0]).toBe('cancel');
        const list = await http()
          .get('/v1/customer/occasions')
          .query({ limit: 50 })
          .set('Authorization', as(customer))
          .expect(200);
        expect(
          (
            list.body as { items: { id: string; nextAction: string | null }[] }
          ).items.find((row) => row.id === detail.id),
        ).toMatchObject({ nextAction: 'cancel' });
      });

      it('OCC-F5: voids a cash balance once the request is cancelled, refunding the deposit', async () => {
        const detail = await acceptedExA(fDay);
        await capture((await paid(detail.id, 'deposit')).payment.id);
        await http()
          .post(`/v1/customer/occasions/${detail.id}/balance-cod`)
          .set('Authorization', as(customer))
          .expect(200);
        expect(await customerGet(detail.id)).toMatchObject({
          balanceStatus: 'cod',
        });
        const orderId = await orderOf(detail.id);
        const done = followed(orderId);
        await cancel(detail.id, randomUUID(), {
          reason: 'تغيّر موعد المناسبة',
          refundTo: 'card',
        }).expect(200);
        await done;
        for (const read of [customerGet, adminGet]) {
          const after = (await read(detail.id)) as Parts;
          expect(after).toMatchObject({
            status: 'cancelled',
            balanceStatus: 'void',
            balanceMethod: 'cod',
          });
          expect(after.payments[1]).toMatchObject({
            part: 'balance',
            status: 'void',
            method: 'cod',
          });
        }
        expect(
          await prisma.orderRefund.findMany({
            where: { orderId },
            select: { amountHalalas: true, destination: true },
          }),
        ).toEqual([{ amountHalalas: 90_750n, destination: 'original' }]);
      });

      it('QA N-3: voids an unpaid card balance once the request is cancelled, with no due date or next action', async () => {
        const detail = await acceptedExA(fDay);
        await capture((await paid(detail.id, 'deposit')).payment.id);
        const before = (await customerGet(detail.id)) as Parts & {
          balanceDueAt: string | null;
        };
        expect(before).toMatchObject({ balanceStatus: 'due' });
        expect(before.balanceDueAt).not.toBeNull();
        const orderId = await orderOf(detail.id);
        const done = followed(orderId);
        await cancel(detail.id, randomUUID(), {
          reason: 'تغيّر موعد المناسبة',
          refundTo: 'card',
        }).expect(200);
        await done;
        for (const read of [customerGet, adminGet]) {
          const after = (await read(detail.id)) as Parts & {
            balanceDueAt: string | null;
          };
          expect(after).toMatchObject({
            status: 'cancelled',
            balanceStatus: 'void',
            balanceDueAt: null,
          });
          expect(after.payments).toEqual([
            expect.objectContaining({ part: 'deposit', status: 'refunded' }),
            expect.objectContaining({
              part: 'balance',
              status: 'void',
              method: null,
            }),
          ]);
        }
        const list = await http()
          .get('/v1/customer/occasions')
          .query({ limit: 50 })
          .set('Authorization', as(customer))
          .expect(200);
        expect(
          (
            list.body as { items: { id: string; nextAction: string | null }[] }
          ).items.find((row) => row.id === detail.id),
        ).toMatchObject({ nextAction: null });
      });

      it('QA N-8 copies the saved address into the order once: its own street and building, district and city', async () => {
        const res = await http()
          .post('/v1/customer/addresses')
          .set('Authorization', as(customer))
          .send({
            label: 'البيت',
            location: INSIDE,
            city: 'الرياض',
            district: 'الملقا',
            street: 'طريق أنس بن مالك',
            building: '12',
          })
          .expect(201);
        const detail = await created(
          exA({
            notes: null,
            eventDate: fDay,
            addressId: (res.body as { id: string }).id,
          }),
        );
        await accept(detail.id).expect(200);
        await capture((await paid(detail.id, 'deposit')).payment.id);
        const { addressSnapshot } = await prisma.order.findUniqueOrThrow({
          where: { id: await orderOf(detail.id) },
          select: { addressSnapshot: true },
        });
        expect(addressSnapshot).toEqual({
          label: 'البيت',
          location: INSIDE,
          city: 'الرياض',
          district: 'الملقا',
          street: 'طريق أنس بن مالك',
          building: '12',
          shortNationalAddress: null,
          driverInstructions: 'استراحة الياسمين، البوابة الشرقية',
        });
        const text = JSON.stringify(addressSnapshot);
        expect(text.split('الرياض')).toHaveLength(2);
        expect(text.split('الملقا')).toHaveLength(2);
      });
    });
  });
});
