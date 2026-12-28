import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import request from 'supertest';
import type { App } from 'supertest/types';
import { paymentsConfig } from '@config/payments.config';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { Money } from '@common/money/money';
import { VAT_IN_GROSS } from '@common/money/vat.constants';
import { CLOCK } from '@common/time/clock.port';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { OutboxStore } from '@infra/database/outbox-store';
import { PrismaService } from '@infra/database/prisma.service';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import {
  FAKE_PAYMENT_SESSIONS,
  FakePaymentProvider,
} from '@integrations/payments/testing';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { ApplyOrderPointsUseCase } from '@modules/loyalty/application/apply-order-points.use-case';
import { ProcessOrderPointsFeedUseCase } from '@modules/loyalty/application/process-order-points-feed.use-case';
import { OutboxOrderPointsFeed } from '@modules/loyalty/infrastructure/outbox-order-points-feed';
import { MaterializeNotificationUseCase } from '@modules/notifications/application/materialize-notification.use-case';
import { ExpireOccasionQuotesUseCase } from '@modules/occasions/application/expire-occasion-quotes.use-case';
import { NotifyOccasionBalanceDueUseCase } from '@modules/occasions/application/notify-occasion-balance-due.use-case';
import { SendOccasionRemindersUseCase } from '@modules/occasions/application/send-occasion-reminders.use-case';
import { OccasionOrderEventsProcessor } from '@modules/occasions/occasion-order-events.processor';
import { ExpireOrderUseCase, ExpireOrdersForDayUseCase } from '@modules/orders';
import { SendCardRefundsUseCase } from '@modules/refunds/application/send-card-refunds.use-case';
import { CreatePlatformVendorUseCase } from '@modules/vendors';
import {
  CatalogJourney,
  type CatalogOptions,
} from '../support/catalog-journey';
import { CheckoutSteps } from '../support/checkout-steps';
import { createHttpApp } from '../support/create-http-app';
import { waitForWorkerEvent } from '../support/wait-for-worker-event';
import { VendorJourney, type TestUser } from '../support/vendor-journey';

type Part = {
  part: string;
  status: string;
  amountHalalas: number;
  refundedHalalas: number;
  method: string | null;
};
type Detail = {
  id: string;
  number: string;
  status: string;
  reviewReason: string | null;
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
  } | null;
  lines: {
    id: string | null;
    unitPriceHalalas: number;
    estimateUnitPriceHalalas: number;
    cookExtraHalalas: number;
    totalHalalas: number;
  }[];
  allowedActions: string[];
  paymentMethods?: string[];
  refundOnCancelHalalas?: number | null;
  paidHalalas: number;
  balanceStatus: string | null;
  balanceOpensAt: string | null;
  balanceDueAt: string | null;
  balanceMethod: string | null;
  payments: Part[];
  orderId: string | null;
  cancelledBy: string | null;
  cancelReason: string | null;
  timeline: { kind: string }[];
};
type Paid = {
  occasion: Detail;
  payment: {
    id: string;
    status: string;
    amountHalalas: number;
    nextAction?: { type: string } | null;
  };
};
type Order = {
  id: string;
  status: string;
  orderType: string;
  subtotalHalalas: number;
  deliveryFeeHalalas: number;
  serviceFeeHalalas: number;
  totalHalalas: number;
  vatHalalas: number;
  paidHalalas: number;
  cashToCollectHalalas: number;
  occasionRequestId: string | null;
  expiresAt: string | null;
  items: {
    quantity: number;
    unitPriceHalalas: number;
    cook: { id: string } | null;
  }[];
  refundableHalalas: number;
  history: unknown[];
  timeline: {
    kind: string;
    amountHalalas: number | null;
    occasionPart: string | null;
  }[];
};
type Summary = {
  id: string;
  status: string;
  totalHalalas: number;
  balanceOverdue: boolean;
};
type Availability = { earliestDate: string | null; days: { date: string }[] };
/** What one case creates; afterEach deletes it, so every case starts from the Baseline. */
type World = {
  vendors: VendorJourney;
  customerIds: string[];
  memo: Map<string, Promise<unknown>>;
};

/** A square no other suite draws a zone at. */
const ZONE = {
  type: 'Polygon',
  coordinates: [
    [
      [55.0, 19.0],
      [55.2, 19.0],
      [55.2, 19.2],
      [55.0, 19.2],
      [55.0, 19.0],
    ],
  ],
};
const INSIDE = { latitude: 19.1, longitude: 55.1 };
const WINDOWS = [
  { start: '08:00', end: '10:00' },
  { start: '12:00', end: '14:00' },
  { start: '17:00', end: '19:00' },
];

/** D0, a Wednesday in Riyadh; the default clock is D0 09:00 and the event is D+5. */
const D0 = '2027-03-10';
const day = (n: number) => RiyadhCalendar.addDays(D0, n);
/** The instant of a Riyadh wall time (UTC+3). */
const riyadh = (date: string, time: string) =>
  new Date(`${date}T${time.length === 5 ? `${time}:00` : time}+03:00`);
const DEFAULT = riyadh(D0, '09:00');
const EVENT = day(5);
/** `balanceDueDaysBefore` 1: D+4 00:00 Riyadh. */
const BALANCE_DUE_AT = '2027-03-13T21:00:00.000Z';
/** The day rows the suite books on, saved before it and put back after every case. */
const RANGE = {
  gte: new Date('2027-03-01T00:00:00.000Z'),
  lte: new Date('2027-03-31T00:00:00.000Z'),
};

const BASELINE_FLAGS = {
  occasions: true,
  kitchens: true,
  loyalty: true,
  wallet: true,
  cancellation: true,
} as const;
/** The seed's COD order types, with `occasion` (§4.4 Ex C). */
const SEED_COD_TYPES = ['ready_meat', 'carcass', 'cooked', 'occasion', 'mixed'];
const ORDER_KEYS_1_0 = [
  'address',
  'allowedTransitions',
  'canCancel',
  'canComplain',
  'cancelReason',
  'couponCode',
  'courier',
  'createdAt',
  'customer',
  'deliveryFeeHalalas',
  'discountHalalas',
  'expiresAt',
  'freshness',
  'fulfilment',
  'fulfilmentDate',
  'history',
  'id',
  'internalNote',
  'items',
  'notes',
  'number',
  'orderType',
  'payment',
  'paymentMethod',
  'pickupPoint',
  'pointsDiscountHalalas',
  'refundableCardHalalas',
  'refundableHalalas',
  'refunds',
  'slaughteredAt',
  'status',
  'subtotalHalalas',
  'timeline',
  'totalHalalas',
  'vatHalalas',
  'vendor',
  'window',
];
const ORDER_ADDITIVE = [
  'adha',
  'cashToCollectHalalas',
  'cookingJob',
  'depositHalalas',
  'occasionRequestId',
  'paidHalalas',
  'reservedAnimalId',
  'serviceFeeHalalas',
  'source',
  'visitFeeCreditHalalas',
];
const ORDER_STATUSES_1_0 = [
  'pending_payment',
  'new',
  'confirmed',
  'preparing',
  'ready',
  'picked_up',
  'out_for_delivery',
  'delivered',
  'collected',
  'delivery_failed',
  'returned',
  'cancelled',
];

const vatOf = (halalas: number) =>
  Money.of(halalas).multiplyByFraction(
    VAT_IN_GROSS.numerator,
    VAT_IN_GROSS.denominator,
  ).halalas;

/**
 * The occasion journeys of the special-services test plan (#136 SVC-QA-1,
 * docs/qa/special-services-test-plan.md, rows OCC-01 to OCC-85; contract
 * docs/contracts/v11-part3/occasions.md). Black-box through HTTP on a fixed clock
 * (`CLOCK`, D0 2027-03-10 09:00 Riyadh, the event on D+5); the jobs run through their use
 * cases at the frozen time. The plan's Baseline is written before every case (flags,
 * the occasion cut-off, COD, the delivery fee, the occasion settings); the customers,
 * staff and vendors of a case are fresh and deleted after it with every request, order,
 * payment, refund and day booking they made. A row that builds on another replays that
 * row's setup in its own case. The OCC-8x rows are staging UI checks: here, the API side
 * of each. Rows waiting for a manager decision are `it.todo`. Writes the operations and
 * occasion settings singletons, put back after the suite: serial settings phase.
 */
describe('Occasion journeys (e2e)', () => {
  const clock = new FixedClock(DEFAULT);
  const fake = new FakePaymentProvider();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let sms: FakeSmsProvider;
  let storage: FakeStorageProvider;
  let suite: VendorJourney;
  let suiteCatalog: CatalogJourney;
  let suiteAdmin: TestUser;
  let options: CatalogOptions;
  let platformVendorId: string;
  let zoneId: string | undefined;
  let productA: string;
  let sizeA: string;
  let fridgeCut: string;
  let productB: string;
  let sizeB: string;
  let productC: string;
  let sizeC: string;
  let mandiId: string | undefined;
  let kitchenId: string | undefined;
  let savedSettings: Prisma.OperationsSettingsUpdateInput;
  let savedFeatures: Record<string, unknown> = {};
  let savedOccasion: Prisma.OccasionSettingsUpdateInput | undefined;
  let savedBookings: { date: Date; carcasses: number }[] = [];
  let savedCapacities: Prisma.DayCapacityCreateManyInput[] = [];
  const roleIds: string[] = [];
  const staffUserIds: string[] = [];
  const tag = randomUUID().slice(0, 8);
  let w: World;

  const http = () => request(app.getHttpServer());
  const bearer = (user: TestUser): [string, string] => [
    'Authorization',
    `Bearer ${user.accessToken}`,
  ];
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;
  const setFlag = (flag: string, on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object(${flag}::text, ${on}::boolean)
    WHERE "singleton"`;

  beforeAll(async () => {
    sms = new FakeSmsProvider();
    storage = new FakeStorageProvider();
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
    platformVendorId = (
      await app.get(CreatePlatformVendorUseCase, { strict: false }).execute()
    ).vendor.id;
    suite = new VendorJourney(app, sms, storage);
    suiteCatalog = new CatalogJourney(app, suite);

    const row = await prisma.operationsSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
    savedFeatures = (row.features ?? {}) as Record<string, unknown>;
    savedSettings = {
      features: row.features as Prisma.InputJsonValue,
      cutoffs: row.cutoffs as Prisma.InputJsonValue,
      codEnabled: row.codEnabled,
      codMaxOrderHalalas: row.codMaxOrderHalalas,
      codAllowedOrderTypes: row.codAllowedOrderTypes,
      codConfirmation: row.codConfirmation,
      minOrderHalalas: row.minOrderHalalas,
      deliveryFeeHalalas: row.deliveryFeeHalalas,
      bookingHorizonDays: row.bookingHorizonDays,
      closedDays: row.closedDays as Prisma.InputJsonValue,
      isPaused: row.isPaused,
    };
    const occasion = await prisma.occasionSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
    savedOccasion = {
      depositPct: occasion.depositPct,
      reviewThresholdCarcasses: occasion.reviewThresholdCarcasses,
      reviewThresholdHalalas: occasion.reviewThresholdHalalas,
      balanceDueDaysBefore: occasion.balanceDueDaysBefore,
      quoteValidityHours: occasion.quoteValidityHours,
      carcassesPerDay: occasion.carcassesPerDay,
      arrivalWindows: (occasion.arrivalWindows ?? []) as Prisma.InputJsonValue,
      productIds: occasion.productIds,
    };
    savedBookings = await prisma.occasionDayBooking.findMany({
      where: { date: RANGE },
    });
    savedCapacities = await prisma.dayCapacity.findMany({
      where: { vendorId: platformVendorId, date: RANGE },
    });
    await writeOperations();

    suiteAdmin = await suite.admin();
    options = await suiteCatalog.options(suiteAdmin);
    fridgeCut = options.cuttingStyleId;
    const occasionCut = await suiteCatalog.listItem(
      suiteAdmin,
      'cutting-styles',
    );
    ({ productId: productA, sizeId: sizeA } = await platformProduct({
      name: { ar: 'خروف نعيمي', en: 'Naemi lamb' },
      sizes: [
        {
          approxWeightGrams: 18_000,
          priceHalalas: 140_000,
          tag: { ar: 'وسط', en: 'Medium' },
        },
      ],
      cuttings: [{ cuttingStyleId: fridgeCut, extraPriceHalalas: 5_000 }],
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
      cuttings: [{ cuttingStyleId: occasionCut, extraPriceHalalas: 3_000 }],
      packagings: [],
    }));
    ({ productId: productC, sizeId: sizeC } = await platformProduct({
      name: { ar: 'ماعز', en: 'Goat' },
      sizes: [
        {
          approxWeightGrams: 12_000,
          priceHalalas: 90_000,
          tag: { ar: 'وسط', en: 'Medium' },
        },
      ],
      cuttings: [],
      packagings: [],
      exclusionItemIds: [],
    }));
    const zone = await http()
      .post('/v1/admin/coverage-zones')
      .set(...bearer(suiteAdmin))
      .send({
        name: { ar: 'منطقة رحلة المناسبات', en: 'Occasion journey zone' },
        city: 'الرياض',
        polygon: ZONE,
      })
      .expect(201);
    zoneId = (zone.body as { id: string }).id;
    // K1 cooks «مندي» at 6,000 an animal on the goat (kit §5).
    const dish = await http()
      .post('/v1/admin/dishes')
      .set(...bearer(suiteAdmin))
      .send({
        name: { ar: `مندي ${tag}`, en: `Mandi ${tag}` },
        servesPeople: 8,
        costHalalas: 3_000,
      })
      .expect(201);
    mandiId = (dish.body as { id: string }).id;
    const kitchen = await http()
      .post('/v1/admin/kitchens')
      .set(...bearer(suiteAdmin))
      .send({
        name: { ar: `مطبخ ${tag}`, en: `Kitchen ${tag}` },
        city: 'الرياض',
        address: 'حي الملقا، الرياض',
        location: { lat: INSIDE.latitude, lng: INSIDE.longitude },
        zoneIds: [zoneId],
        dishIds: [mandiId],
        dailyCapacity: 50,
      })
      .expect(201);
    kitchenId = (kitchen.body as { id: string }).id;
    await http()
      .put(`/v1/admin/products/${productC}/cooking`)
      .set(...bearer(suiteAdmin))
      .send({ cookOptions: [{ dishId: mandiId, extraPriceHalalas: 6_000 }] })
      .expect(200);
  });

  beforeEach(async () => {
    clock.set(DEFAULT);
    await writeOperations();
    await writeOccasionSettings();
    w = {
      vendors: new VendorJourney(app, sms, storage),
      customerIds: [],
      memo: new Map(),
    };
  });

  afterEach(async () => {
    if (w !== undefined) await cleanWorld(w);
  });

  afterAll(async () => {
    if (app === undefined) return;
    // Each step runs whatever an earlier one did; the first failure is thrown at the end.
    let failure: Error | undefined;
    const step = async (work: () => Promise<unknown>) => {
      try {
        await work();
      } catch (error) {
        failure ??= error instanceof Error ? error : new Error(String(error));
      }
    };
    try {
      await step(() =>
        prisma.operationsSettings.update({
          where: { singleton: true },
          data: savedSettings,
        }),
      );
      await step(async () => {
        if (savedOccasion !== undefined)
          await prisma.occasionSettings.update({
            where: { singleton: true },
            data: savedOccasion,
          });
      });
      await step(() => restoreDays());
      await step(() =>
        prisma.auditLog.deleteMany({
          where: {
            actorId: {
              in: [suiteAdmin?.userId, ...staffUserIds].filter(
                (id) => id !== undefined,
              ),
            },
          },
        }),
      );
      const ids = (id: string | undefined) => (id === undefined ? [] : [id]);
      await step(() =>
        prisma.auditLog.deleteMany({
          where: {
            entityId: {
              in: [...ids(zoneId), ...ids(kitchenId), ...ids(mandiId)],
            },
          },
        }),
      );
      await step(() =>
        prisma.staffMember.deleteMany({
          where: { userId: { in: staffUserIds } },
        }),
      );
      await step(() =>
        prisma.staffRole.deleteMany({ where: { id: { in: roleIds } } }),
      );
      // OCC-17b's kitchen user; the user row goes with the suite's phones.
      await step(() =>
        prisma.userAccess.deleteMany({
          where: { kitchenId: { in: ids(kitchenId) } },
        }),
      );
      await step(() =>
        prisma.kitchen.deleteMany({ where: { id: { in: ids(kitchenId) } } }),
      );
      await step(() => suiteCatalog.cleanUp());
      await step(() =>
        prisma.dish.deleteMany({ where: { id: { in: ids(mandiId) } } }),
      );
      await step(() =>
        prisma.coverageZone.deleteMany({ where: { id: { in: ids(zoneId) } } }),
      );
      await step(() => suite.cleanUp());
      await step(() =>
        app
          .get<Queue>(getQueueToken(QUEUE_NAMES.occasionOrderEvents))
          .obliterate({ force: true }),
      );
    } finally {
      await app.close();
    }
    if (failure !== undefined) throw failure;
  });

  // ---------------------------------------------------------------- baseline

  /** The plan's Baseline on the shared operations row; flags not named keep the suite's start. */
  function writeOperations() {
    const cutoffs = (savedSettings.cutoffs ?? {}) as Record<string, unknown>;
    return prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        features: { ...savedFeatures, ...BASELINE_FLAGS },
        cutoffs: { ...cutoffs, occasion: { time: '16:00', leadDays: 2 } },
        codEnabled: true,
        codMaxOrderHalalas: null,
        codAllowedOrderTypes: SEED_COD_TYPES,
        codConfirmation: 'review',
        minOrderHalalas: 0,
        deliveryFeeHalalas: 2_500,
        bookingHorizonDays: 14,
        closedDays: [],
        isPaused: false,
      },
    });
  }

  const occasionBody = (overrides: Record<string, unknown> = {}) => ({
    depositPct: 30,
    reviewThresholdCarcasses: 5,
    reviewThresholdHalalas: 1_000_000,
    balanceDueDaysBefore: 1,
    quoteValidityHours: 48,
    carcassesPerDay: 20,
    arrivalWindows: WINDOWS,
    productIds: [productA, productB, productC],
    ...overrides,
  });

  function writeOccasionSettings() {
    return prisma.occasionSettings.update({
      where: { singleton: true },
      data: occasionBody(),
    });
  }

  async function restoreDays() {
    await prisma.occasionDayBooking.deleteMany({ where: { date: RANGE } });
    if (savedBookings.length > 0)
      await prisma.occasionDayBooking.createMany({ data: savedBookings });
    await prisma.dayCapacity.deleteMany({
      where: { vendorId: platformVendorId, date: RANGE },
    });
    if (savedCapacities.length > 0)
      await prisma.dayCapacity.createMany({ data: savedCapacities });
  }

  // ----------------------------------------------------------------- cleanup

  async function cleanWorld(world: World) {
    const userIds = world.customerIds;
    const requests = await prisma.occasionRequest.findMany({
      where: { userId: { in: userIds } },
      select: { id: true },
    });
    const requestIds = requests.map(({ id }) => id);
    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { userId: { in: userIds } },
          { occasionRequestId: { in: requestIds } },
        ],
      },
      select: { id: true },
    });
    const orderIds = orders.map(({ id }) => id);
    const payments = await prisma.payment.findMany({
      where: { orderId: { in: orderIds } },
      select: { id: true },
    });
    const paymentIds = payments.map(({ id }) => id);
    await prisma.$executeRaw`
      DELETE FROM "outbox_events"
      WHERE "payload"->>'orderId' = ANY(${orderIds}::text[])
        OR "payload"->>'userId' = ANY(${userIds}::text[])
        OR "payload"->>'occasionRequestId' = ANY(${requestIds}::text[])`;
    await prisma.idempotencyKey.deleteMany({
      where: {
        OR: [
          ...userIds.map((id) => ({ key: { startsWith: `${id}:` } })),
          ...[...orderIds, ...paymentIds, ...requestIds].map((id) => ({
            key: { contains: id },
          })),
        ],
      },
    });
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: [...requestIds, ...orderIds, ...userIds] } },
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
    // The ledgers are insert-only in the application; a test removes its own rows.
    await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
    await prisma.orderRefund.deleteMany({ where: payment });
    await prisma.refund.deleteMany({ where: { payment } });
    await prisma.paymentEvent.deleteMany({ where: { payment } });
    await prisma.payment.deleteMany({ where: payment });
    await prisma.walletTransaction.deleteMany({
      where: { wallet: { userId: { in: userIds } } },
    });
    await prisma.wallet.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.pointsTransaction.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.pointsAccount.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.vendorLedgerEntry.deleteMany({ where: payment });
    const shipments = await prisma.shipment.findMany({
      where: payment,
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: shipments.map(({ id }) => id) } },
    });
    await prisma.shipment.deleteMany({ where: payment });
    await prisma.complaint.deleteMany({ where: payment });
    const jobs = await prisma.cookingJob.findMany({
      where: { orderId: { in: orderIds } },
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: jobs.map(({ id }) => id) } },
    });
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
    await restoreDays();
    await world.vendors.cleanUp();
  }

  // ----------------------------------------------------------------- helpers

  function once<T>(key: string, make: () => Promise<T>): Promise<T> {
    if (!w.memo.has(key)) w.memo.set(key, make());
    return w.memo.get(key) as Promise<T>;
  }

  async function platformProduct(
    overrides: Record<string, unknown>,
  ): Promise<{ productId: string; sizeId: string }> {
    const image = await suiteCatalog.image(suiteAdmin, 'admin');
    const res = await http()
      .post('/v1/admin/products')
      .set(...bearer(suiteAdmin))
      .send(suiteCatalog.body(options, [image], overrides))
      .expect(201);
    const productId = (res.body as { id: string }).id;
    suiteCatalog.rememberProduct(productId);
    await http()
      .post(`/v1/admin/products/${productId}/publish`)
      .set(...bearer(suiteAdmin))
      .expect(200);
    const product = await http()
      .get(`/v1/public/products/${productId}`)
      .expect(200);
    const sizeId = (product.body as { sizes: { id: string }[] }).sizes[0]?.id;
    if (sizeId === undefined) throw new Error('Missing size');
    return { productId, sizeId };
  }

  /** A signed-in customer with a full name, an address in the zone and a device (push). */
  async function customer(
    label: string,
  ): Promise<TestUser & { addressId: string }> {
    const user = await w.vendors.customer(label);
    w.customerIds.push(user.userId);
    await http()
      .patch('/v1/customer/profile')
      .set(...bearer(user))
      .send({ fullName: 'أبو خالد' })
      .expect(200);
    const address = await http()
      .post('/v1/customer/addresses')
      .set(...bearer(user))
      .send({ label: 'البيت', location: INSIDE, city: 'الرياض' })
      .expect(201);
    await http()
      .post('/v1/customer/devices')
      .set(...bearer(user))
      .send({
        fcmToken: `token-${randomUUID()}`,
        platform: 'ios',
        appVersion: 'test',
      })
      .expect(201);
    return { ...user, addressId: (address.body as { id: string }).id };
  }
  const a = () => once('a', () => customer('occ-a'));
  const b = () => once('b', () => customer('occ-b'));
  const admin = () => once('admin', () => w.vendors.admin());

  /** V1: a vendor user of the platform vendor (Jazlah), the occasions' only seller. */
  const v1 = () =>
    once('v1', async () => {
      const phone = w.vendors.phone('occ-v1');
      const user = await w.vendors.signIn(phone, 'customer');
      await prisma.userAccess.create({
        data: {
          userId: user.userId,
          audience: 'vendor',
          organisationId: platformVendorId,
        },
      });
      return w.vendors.signIn(phone, 'vendor');
    });

  /**
   * A staff member with these areas, signed in as an admin, through the staff routes
   * (behind `staffRoles`, on for the call and then back as the suite found it).
   */
  async function member(permissions: string[]): Promise<TestUser> {
    await setFlag('staffRoles', true);
    const phone = suite.phone('occ-staff');
    const owner = await admin();
    try {
      const n = roleIds.length + 1;
      const role = await http()
        .post('/v1/admin/roles')
        .set(...bearer(owner))
        .send({
          name: { ar: `دور ${tag} ${n}`, en: `Role ${tag} ${n}` },
          permissions,
        })
        .expect(201);
      roleIds.push((role.body as { id: string }).id);
      const staff = await http()
        .post('/v1/admin/staff')
        .set(...bearer(owner))
        .send({
          name: `موظف ${tag}`,
          phone,
          roleId: (role.body as { id: string }).id,
        })
        .expect(201);
      staffUserIds.push((staff.body as { id: string }).id);
    } finally {
      await setFlag('staffRoles', savedFeatures.staffRoles === true);
    }
    return suite.signIn(phone, 'admin');
  }

  type Customer = TestUser & { addressId: string };

  /** Ex A: 2 × Naemi medium, fridge cut, vacuum, delivered on D+5. */
  const exA = (user: Customer, overrides: Record<string, unknown> = {}) => ({
    typeId: aqiqahId,
    hostName: 'أبو خالد',
    guestCount: 60,
    eventDate: EVENT,
    window: { start: '12:00', end: '14:00' },
    fulfilment: 'delivery',
    addressId: user.addressId,
    locationNote: 'استراحة الياسمين، البوابة الشرقية',
    lines: [
      {
        productId: productA,
        sizeId: sizeA,
        quantity: 2,
        cuttingStyleId: fridgeCut,
        packaging: 'vacuum',
        exclusionItemIds: [],
        cookDishId: null,
      },
    ],
    notes: null,
    ...overrides,
  });
  /** Ex B: 8 × Harri large, the first cut by default. */
  const exB = (user: Customer, overrides: Record<string, unknown> = {}) =>
    exA(user, {
      hostName: 'خالد العتيبي',
      guestCount: 300,
      window: { start: '17:00', end: '19:00' },
      locationNote: null,
      lines: [{ productId: productB, sizeId: sizeB, quantity: 8 }],
      ...overrides,
    });
  /** Ex C: 3 × goat with «مندي», delivered. */
  const exC = (user: Customer, overrides: Record<string, unknown> = {}) =>
    exA(user, {
      lines: [
        {
          productId: productC,
          sizeId: sizeC,
          quantity: 3,
          cookDishId: mandiId,
        },
      ],
      ...overrides,
    });
  const EX_B_QUOTE = {
    carcassUnitHalalas: 118_000,
    servicesHalalas: 49_567,
    deliveryHalalas: 5_000,
    note: 'شامل الذبح والتقطيع',
  };

  let aqiqahId: string;
  beforeAll(async () => {
    aqiqahId = (
      await prisma.occasionType.findUniqueOrThrow({ where: { code: 'aqiqah' } })
    ).id;
  });

  const estimate = (user: TestUser, body: object) =>
    http()
      .post('/v1/customer/occasions/estimate')
      .set(...bearer(user))
      .send(body);
  const submit = (user: TestUser, body: object, key: string = randomUUID()) =>
    http()
      .post('/v1/customer/occasions')
      .set(...bearer(user))
      .set('Idempotency-Key', key)
      .send(body);
  const created = async (user: TestUser, body: object) =>
    (await submit(user, body).expect(201)).body as Detail;
  const detail = async (user: TestUser, id: string) =>
    (
      await http()
        .get(`/v1/customer/occasions/${id}`)
        .set(...bearer(user))
        .expect(200)
    ).body as Detail;
  const adminDetail = async (id: string) =>
    (
      await http()
        .get(`/v1/admin/occasions/${id}`)
        .set(...bearer(await admin()))
        .expect(200)
    ).body as Detail;
  const accept = (user: TestUser, id: string) =>
    http()
      .post(`/v1/customer/occasions/${id}/accept-quote`)
      .set(...bearer(user));
  const requestChange = (user: TestUser, id: string) =>
    http()
      .post(`/v1/customer/occasions/${id}/request-change`)
      .set(...bearer(user))
      .send({ note: 'نبيها 3 بدل 2' });
  /** The admin quote, expecting `status`. */
  const quote = async (id: string, body: object = EX_B_QUOTE, status = 200) =>
    http()
      .post(`/v1/admin/occasions/${id}/quote`)
      .set(...bearer(await admin()))
      .send(body)
      .expect(status);
  const reject = async (id: string, status = 200) =>
    http()
      .post(`/v1/admin/occasions/${id}/reject`)
      .set(...bearer(await admin()))
      .send({ reason: 'لا يتوفر العدد في هذا التاريخ' })
      .expect(status);
  const cancel = (
    user: TestUser,
    id: string,
    body: object = { reason: 'تغيّر موعد المناسبة' },
    key: string = randomUUID(),
  ) =>
    http()
      .post(`/v1/customer/occasions/${id}/cancel`)
      .set(...bearer(user))
      .set('Idempotency-Key', key)
      .send(body);
  const pay = (
    user: TestUser,
    id: string,
    part: string,
    key: string = randomUUID(),
    method = 'mada',
  ) =>
    http()
      .post(`/v1/customer/occasions/${id}/pay`)
      .set(...bearer(user))
      .set('Idempotency-Key', key)
      .send({ part, method });
  const paid = async (user: TestUser, id: string, part: string) =>
    (await pay(user, id, part).expect(200)).body as Paid;
  /** A payment a minute after the last one, as a customer pays the balance later (newest first needs an order). */
  const paidLater = (user: TestUser, id: string, part: string) => {
    clock.set(new Date(clock.now().getTime() + 60_000));
    return paid(user, id, part);
  };
  const balanceCod = (user: TestUser, id: string) =>
    http()
      .post(`/v1/customer/occasions/${id}/balance-cod`)
      .set(...bearer(user));

  /** Sends the fake provider's `captured` webhook; returns a replay of the same event. */
  async function capture(paymentId: string) {
    const callback = fake.resolve(paymentId, 'captured');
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
    return send;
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
        .set(...bearer(await admin()))
        .expect(200)
    ).body as Order;
  const customerOrder = async (user: TestUser, orderId: string) =>
    (
      await http()
        .get(`/v1/customer/orders/${orderId}`)
        .set(...bearer(user))
        .expect(200)
    ).body as Order;
  const orderCancel = (user: TestUser, orderId: string, refundTo = 'card') =>
    http()
      .post(`/v1/customer/orders/${orderId}/cancel`)
      .set(...bearer(user))
      .set('Idempotency-Key', randomUUID())
      .send({ reason: 'changed_mind', refundTo });
  /** The admin order cancel, expecting `status`. */
  const adminCancel = async (
    orderId: string,
    extra: object = {},
    status = 200,
  ) =>
    http()
      .post(`/v1/admin/orders/${orderId}/cancel`)
      .set(...bearer(await admin()))
      .send({ reason: 'طلب العميل بالهاتف', refundTo: 'card', ...extra })
      .expect(status);
  /** The admin «استرداد» of the whole order to the card (manager, 2026-12-24: also a delivered one). */
  const refundOrder = async (orderId: string) =>
    http()
      .post(`/v1/admin/orders/${orderId}/refund`)
      .set(...bearer(await admin()))
      .set('Idempotency-Key', randomUUID())
      .send({ reason: 'رجعت الذبائح بعد التسليم', refundTo: 'card' });
  const cancellationQuote = (user: TestUser, orderId: string) =>
    http()
      .get(`/v1/customer/orders/${orderId}/cancellation-quote`)
      .set(...bearer(user));
  const startPreparing = (
    user: TestUser,
    orderId: string,
    audience: 'vendor' | 'admin',
  ) =>
    http()
      .post(`/v1/${audience}/orders/${orderId}/start-preparing`)
      .set(...bearer(user))
      .send({
        slaughteredAt: new Date(clock.now().getTime() - 60_000).toISOString(),
      });
  /** V1 moves its order: `preparing` through start-preparing, the rest by transition. */
  async function vendorMove(orderId: string, ...steps: string[]) {
    const vendor = await v1();
    for (const to of steps) {
      if (to === 'preparing')
        await startPreparing(vendor, orderId, 'vendor').expect(200);
      else
        await http()
          .post(`/v1/vendor/orders/${orderId}/transition`)
          .set(...bearer(vendor))
          .send({ to })
          .expect(200);
    }
  }

  const booked = async (date = EVENT) =>
    (
      await prisma.occasionDayBooking.findUnique({
        where: { date: new Date(`${date}T00:00:00.000Z`) },
      })
    )?.carcasses ?? 0;
  /** OCC-18/19: carcasses already held on the day (no HTTP route holds without a request). */
  const hold = (carcasses: number, date = EVENT) => {
    const at = new Date(`${date}T00:00:00.000Z`);
    return prisma.occasionDayBooking.upsert({
      where: { date: at },
      create: { date: at, carcasses },
      update: { carcasses },
    });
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
  /** Turns the request's facts of `kind` into inbox notifications; their texts and channels. */
  async function materialized(requestId: string, kind: string) {
    const events = await prisma.outboxEvent.findMany({
      where: {
        topic: 'notifications.transactional',
        AND: [
          { payload: { path: ['occasionRequestId'], equals: requestId } },
          { payload: { path: ['kind'], equals: kind } },
        ],
      },
      select: { id: true },
    });
    for (const { id } of events)
      await app.get(MaterializeNotificationUseCase).execute(id);
    return prisma.notification.findMany({
      where: { occasionRequestId: requestId, type: kind },
      select: {
        bodyAr: true,
        bodyEn: true,
        deliveries: { select: { channel: true } },
      },
    });
  }
  const channelsOf = (rows: { deliveries: { channel: string }[] }[]) =>
    [
      ...new Set(rows.flatMap((row) => row.deliveries.map((d) => d.channel))),
    ].sort();

  /** Waits for the order-events job of an order (set up before the action). */
  const followed = (orderId: string) =>
    waitForWorkerEvent(
      app.get(OccasionOrderEventsProcessor).worker,
      'completed',
      (job) => (job.data as { orderId?: string }).orderId === orderId,
    );

  const ledger = async (orderId: string, kind: 'capture' | 'refund') =>
    (
      await prisma.paymentLedgerEntry.findMany({
        where: { kind, payment: { orderId } },
        select: { amountHalalas: true, paymentId: true },
      })
    ).map((row) => ({
      amount: Number(row.amountHalalas),
      paymentId: row.paymentId,
    }));
  const paymentsOf = (orderId: string) =>
    prisma.payment.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        status: true,
        occasionPart: true,
        amountHalalas: true,
      },
    });
  const orderRefunds = async (orderId: string) =>
    (
      await prisma.orderRefund.findMany({
        where: { orderId },
        select: { amountHalalas: true, destination: true, paymentId: true },
      })
    ).map((row) => ({ ...row, amountHalalas: Number(row.amountHalalas) }));
  const sendCardRefunds = () => app.get(SendCardRefundsUseCase).execute(50);

  /** The order's outbox entries only (other suites' entries stay theirs). */
  function ownStore(orderIds: string[]): OutboxStore {
    const store = app.get(OutboxStore);
    return {
      // Asked by order, not the store's oldest 100: a local database keeps other runs' rows.
      pending: (topic: string) =>
        prisma.outboxEvent.findMany({
          where: {
            topic,
            processedAt: null,
            OR: orderIds.map((orderId) => ({
              payload: { path: ['orderId'], equals: orderId },
            })),
          },
          orderBy: { createdAt: 'asc' },
        }),
      complete: (id: string) => store.complete(id),
    } as unknown as OutboxStore;
  }
  const runPointsFeed = (orderIds: string[]) =>
    new ProcessOrderPointsFeedUseCase(
      new OutboxOrderPointsFeed(ownStore(orderIds)),
      app.get(ApplyOrderPointsUseCase),
    ).execute();
  const earned = (orderId: string) =>
    prisma.pointsTransaction.findMany({
      where: { orderId, idempotencyKey: `earn:${orderId}` },
      select: { points: true },
    });

  const expireQuotes = () => app.get(ExpireOccasionQuotesUseCase).execute();
  const balanceDueJob = () =>
    app.get(NotifyOccasionBalanceDueUseCase).execute();
  const remindersJob = () => app.get(SendOccasionRemindersUseCase).execute();

  // ------------------------------------------------------- the plan's stages

  /** OCC-04: Ex A submitted at D0 09:00, auto-quoted. */
  async function quotedA(
    user?: Customer,
    overrides: Record<string, unknown> = {},
  ) {
    const owner = user ?? (await a());
    return created(owner, exA(owner, overrides));
  }
  /** OCC-05: accepted. */
  async function acceptedA(
    user?: Customer,
    overrides: Record<string, unknown> = {},
  ) {
    const owner = user ?? (await a());
    const request = await quotedA(owner, overrides);
    await accept(owner, request.id).expect(200);
    return request;
  }
  /** OCC-06: the deposit started, not captured. */
  async function depositStarted(user?: Customer) {
    const owner = user ?? (await a());
    const request = await acceptedA(owner);
    const deposit = await paid(owner, request.id, 'deposit');
    return { request, deposit, orderId: await orderOf(request.id) };
  }
  /** OCC-07: the deposit captured; `replay` sends the same webhook again. */
  async function depositPaid(user?: Customer) {
    const started = await depositStarted(user);
    const replay = await capture(started.deposit.payment.id);
    return { ...started, replay };
  }
  /** OCC-08: deposit and balance captured. */
  async function fullyPaid(user?: Customer) {
    const owner = user ?? (await a());
    const done = await depositPaid(owner);
    const balance = await paidLater(owner, done.request.id, 'balance');
    await capture(balance.payment.id);
    return { ...done, balance };
  }
  /** OCC-10: OCC-08, then delivered by V1 and its order-events job done. */
  async function deliveredA(user?: Customer) {
    const paidA = await fullyPaid(user);
    const done = followed(paidA.orderId);
    await vendorMove(
      paidA.orderId,
      'preparing',
      'ready',
      'picked_up',
      'out_for_delivery',
      'delivered',
    );
    await done;
    return paidA;
  }
  /** OCC-34/58 (option B, manager 2026-12-24): OCC-08, out for delivery, then failed and returned by the admin. */
  async function returnedA(user?: Customer) {
    const paidA = await fullyPaid(user);
    await vendorMove(
      paidA.orderId,
      'preparing',
      'ready',
      'picked_up',
      'out_for_delivery',
    );
    // Only `returned` of the two queues a follow-order job (delivery_failed is ignored).
    const done = followed(paidA.orderId);
    for (const to of ['delivery_failed', 'returned'])
      await http()
        .post(`/v1/admin/orders/${paidA.orderId}/transition`)
        .set(...bearer(await admin()))
        .send({ to })
        .expect(200);
    await done;
    return paidA;
  }
  /** The order's refund rows, largest first (the balance before the deposit for Ex A). */
  const refundRows = async (orderId: string) =>
    (await orderRefunds(orderId)).sort(
      (x, y) => y.amountHalalas - x.amountHalalas,
    );
  /** The order's points reversals, summed. */
  const reversed = async (orderId: string) =>
    (
      await prisma.pointsTransaction.findMany({
        where: { orderId, type: 'reversal' },
        select: { points: true },
      })
    ).reduce((sum, row) => sum + row.points, 0);
  type VatRow = {
    date: string;
    vatHalalas: number;
    refundedHalalas: number;
    refundedVatHalalas: number;
    netVatHalalas: number;
  };
  /** `order_refunds.created_at` is the database's now(), not the app Clock: put the order's refunds on the test clock's day. */
  const refundsAtClock = (orderId: string) =>
    prisma.orderRefund.updateMany({
      where: { orderId },
      data: { createdAt: clock.now() },
    });
  /** The admin VAT report from D0 to D+6, with the `finance` flag on. */
  async function vatReport() {
    await setFlag('finance', true);
    return (
      await http()
        .get('/v1/admin/reports/vat')
        .query({ from: D0, to: day(6) })
        .set(...bearer(await admin()))
        .expect(200)
    ).body as Omit<VatRow, 'date'> & { rows: VatRow[] };
  }
  /** OCC-09: paid in full at once. */
  async function paidInFull() {
    const user = await a();
    const request = await acceptedA(user);
    const full = await paid(user, request.id, 'full');
    await capture(full.payment.id);
    return { request, full, orderId: await orderOf(request.id) };
  }
  /** OCC-12/13: Ex B, admin-quoted. */
  async function quotedB() {
    const user = await a();
    const large = await created(user, exB(user));
    await quote(large.id);
    return large;
  }
  /** OCC-14: Ex B accepted, deposit and balance captured. */
  async function paidB() {
    const user = await a();
    const large = await quotedB();
    await accept(user, large.id).expect(200);
    const deposit = await paid(user, large.id, 'deposit');
    await capture(deposit.payment.id);
    // shortcut: same-instant payments have no tie-breaker yet (manager asked API-1); go back to one instant after the fix.
    const balance = await paidLater(user, large.id, 'balance');
    await capture(balance.payment.id);
    return { large, deposit, balance, orderId: await orderOf(large.id) };
  }

  // =========================================== happy paths, status at each step

  describe('happy paths', () => {
    it('OCC-01 estimate: Ex A 302,500 with VAT 39,457, deposit 90,750, balance 211,750; nothing stored', async () => {
      const user = await a();
      const res = await estimate(user, exA(user)).expect(200);
      expect(res.body).toMatchObject({
        totalHalalas: 302_500,
        vatHalalas: 39_457,
        depositPct: 30,
        depositHalalas: 90_750,
        balanceHalalas: 211_750,
        needsQuote: false,
        lines: [
          {
            id: null,
            unitPriceHalalas: 150_000,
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
        await prisma.occasionRequest.count({ where: { userId: user.userId } }),
      ).toBe(0);
    });

    it('OCC-02 estimate = cart price: the line part 300,000 equals the cart subtotal; VAT by the same rule', async () => {
      const user = await a();
      const res = await estimate(user, exA(user)).expect(200);
      const est = res.body as {
        totalHalalas: number;
        vatHalalas: number;
        breakdown: { kind: string; amountHalalas: number }[];
      };
      await http()
        .post('/v1/customer/cart/items')
        .set(...bearer(user))
        .send({
          productId: productA,
          sizeId: sizeA,
          cuttingStyleId: fridgeCut,
          packaging: 'vacuum',
          exclusionItemIds: [],
          quantity: 2,
        })
        .expect(200);
      const cart = (
        await http()
          .get('/v1/customer/cart')
          .set(...bearer(user))
          .expect(200)
      ).body as {
        subtotalHalalas: number;
        totalHalalas: number;
        vatHalalas: number;
      };
      const line = est.breakdown.find((entry) => entry.kind === 'line');
      expect(line?.amountHalalas).toBe(300_000);
      expect(cart.subtotalHalalas).toBe(300_000);
      expect(cart.vatHalalas).toBe(vatOf(cart.totalHalalas));
      expect(est.vatHalalas).toBe(vatOf(est.totalHalalas));
    });

    it('OCC-03 lead time: at D0 16:01 D+2 is PAST_CUTOFF on estimate and submit, D+3 accepted, earliestDate D+3', async () => {
      clock.set(riyadh(D0, '16:01'));
      const user = await a();
      for (const call of [
        estimate(user, exA(user, { eventDate: day(2) })),
        submit(user, exA(user, { eventDate: day(2) })),
      ]) {
        const res = await call.expect(409);
        expect(res.body).toMatchObject({
          code: 'DAY_NOT_AVAILABLE',
          details: { reason: 'PAST_CUTOFF' },
        });
      }
      expect(
        await prisma.occasionRequest.count({ where: { userId: user.userId } }),
      ).toBe(0);
      await estimate(user, exA(user, { eventDate: day(3) })).expect(200);
      await submit(user, exA(user, { eventDate: day(3) })).expect(201);
      const availability = (
        await http()
          .get('/v1/customer/occasions/availability')
          .query({ fulfilment: 'delivery', addressId: user.addressId })
          .set(...bearer(user))
          .expect(200)
      ).body as Availability;
      expect(availability.earliestDate).toBe(day(3));
    });

    it('OCC-04 submit, small: 201 auto-quoted at 302,500, quote expires D+2 09:00; no order', async () => {
      const user = await a();
      const res = await submit(user, exA(user)).expect(201);
      const body = res.body as Detail;
      expect(body).toMatchObject({
        status: 'quoted',
        reviewReason: null,
        estimateHalalas: 302_500,
        quotedHalalas: 302_500,
        quote: {
          carcassUnitHalalas: null,
          servicesHalalas: 0,
          deliveryHalalas: 2_500,
        },
        quoteExpiresAt: '2027-03-12T06:00:00.000Z',
        orderId: null,
      });
      expect(
        await prisma.order.count({ where: { occasionRequestId: body.id } }),
      ).toBe(0);
    });

    it('OCC-05 accept: unchanged 302,500, accepted with pay_deposit, pay_full, cancel; no order', async () => {
      const user = await a();
      const request = await quotedA(user);
      const res = await accept(user, request.id).expect(200);
      expect(res.body).toMatchObject({
        status: 'accepted',
        quotedHalalas: 302_500,
        orderId: null,
      });
      expect((res.body as Detail).allowedActions).toEqual(
        expect.arrayContaining(['pay_deposit', 'pay_full', 'cancel']),
      );
      expect(
        await prisma.order.count({ where: { occasionRequestId: request.id } }),
      ).toBe(0);
    });

    it('OCC-06 deposit start: one payment 90,750 initiated on a pending_payment order of 302,500 without expiry; 2 carcasses held', async () => {
      const user = await a();
      const { request, deposit, orderId } = await depositStarted(user);
      expect(deposit.payment).toMatchObject({
        status: 'initiated',
        amountHalalas: 90_750,
      });
      expect(await paymentsOf(orderId)).toEqual([
        {
          id: deposit.payment.id,
          status: 'initiated',
          occasionPart: 'deposit',
          amountHalalas: 90_750n,
        },
      ]);
      expect(await adminOrder(orderId)).toMatchObject({
        status: 'pending_payment',
        expiresAt: null,
        orderType: 'occasion',
        occasionRequestId: request.id,
        totalHalalas: 302_500,
        vatHalalas: 39_457,
        deliveryFeeHalalas: 2_500,
        serviceFeeHalalas: 0,
        paidHalalas: 0,
      });
      expect(await booked()).toBe(2);
      const shown = await detail(user, request.id);
      expect(shown.status).toBe('accepted');
      expect(shown.payments.find((p) => p.part === 'deposit')?.status).toBe(
        'pending',
      );
    });

    it('OCC-07 deposit captured: 1 ledger capture 90,750, paid 90,750 not 302,500; deposit_paid, balance due D+4 00:00; order confirmed', async () => {
      const user = await a();
      const { request, deposit, orderId } = await depositPaid(user);
      expect((await paymentsOf(orderId)).map((p) => [p.id, p.status])).toEqual([
        [deposit.payment.id, 'captured'],
      ]);
      expect(await ledger(orderId, 'capture')).toEqual([
        { amount: 90_750, paymentId: deposit.payment.id },
      ]);
      expect(await adminOrder(orderId)).toMatchObject({
        status: 'confirmed',
        paidHalalas: 90_750,
      });
      expect(await detail(user, request.id)).toMatchObject({
        status: 'deposit_paid',
        paidHalalas: 90_750,
        balanceOpensAt: DEFAULT.toISOString(),
        balanceDueAt: BALANCE_DUE_AT,
      });
    });

    it('OCC-08 balance: a 2nd payment 211,750; 2 ledger captures adding to 302,500 = quoted = order total; scheduled, the order stays confirmed', async () => {
      const user = await a();
      const done = await depositPaid(user);
      const historyBefore = (await adminOrder(done.orderId)).history.length;
      const balance = await paidLater(user, done.request.id, 'balance');
      expect(balance.payment.amountHalalas).toBe(211_750);
      await capture(balance.payment.id);
      const payments = await paymentsOf(done.orderId);
      expect(
        payments.map((p) => [p.occasionPart, p.status, p.amountHalalas]),
      ).toEqual([
        ['deposit', 'captured', 90_750n],
        ['balance', 'captured', 211_750n],
      ]);
      const captures = await ledger(done.orderId, 'capture');
      expect(captures).toHaveLength(2);
      expect(captures.reduce((sum, row) => sum + row.amount, 0)).toBe(302_500);
      const order = await adminOrder(done.orderId);
      expect(order).toMatchObject({
        status: 'confirmed',
        totalHalalas: 302_500,
        paidHalalas: 302_500,
      });
      expect(order.history).toHaveLength(historyBefore);
      expect(await detail(user, done.request.id)).toMatchObject({
        status: 'scheduled',
        quotedHalalas: 302_500,
        paidHalalas: 302_500,
      });
    });

    it('OCC-09 full payment: 1 payment 302,500 (full), 1 ledger capture; payments [full]; scheduled, order pending_payment → confirmed', async () => {
      const user = await a();
      const request = await acceptedA(user);
      const full = await paid(user, request.id, 'full');
      expect(full.payment.amountHalalas).toBe(302_500);
      const orderId = await orderOf(request.id);
      expect((await adminOrder(orderId)).status).toBe('pending_payment');
      await capture(full.payment.id);
      expect((await paymentsOf(orderId)).map((p) => p.occasionPart)).toEqual([
        'full',
      ]);
      expect(await ledger(orderId, 'capture')).toEqual([
        { amount: 302_500, paymentId: full.payment.id },
      ]);
      const shown = await detail(user, request.id);
      expect(shown.status).toBe('scheduled');
      expect(shown.payments.map((p) => p.part)).toEqual(['full']);
      expect((await adminOrder(orderId)).status).toBe('confirmed');
    });

    it('OCC-10 fulfilment: V1 delivers; money unchanged; 3,000 points once (earn:<orderId>); fulfilled', async () => {
      const user = await a();
      const { request, orderId } = await fullyPaid(user);
      const done = followed(orderId);
      await vendorMove(
        orderId,
        'preparing',
        'ready',
        'picked_up',
        'out_for_delivery',
        'delivered',
      );
      await done;
      expect(await adminOrder(orderId)).toMatchObject({
        status: 'delivered',
        totalHalalas: 302_500,
        paidHalalas: 302_500,
      });
      expect((await detail(user, request.id)).status).toBe('fulfilled');
      await runPointsFeed([orderId]);
      await runPointsFeed([orderId]);
      expect(await earned(orderId)).toEqual([{ points: 3_000 }]);
    });

    it('OCC-11 pickup: 300,000 (VAT 39,130, deposit 90,000, balance 210,000) over 2 payments; collected; 3,000 points', async () => {
      const user = await a();
      const pickup = { fulfilment: 'pickup', addressId: undefined };
      const request = await created(user, exA(user, pickup));
      expect(request).toMatchObject({
        quotedHalalas: 300_000,
        vatHalalas: 39_130,
        depositHalalas: 90_000,
        balanceHalalas: 210_000,
      });
      await accept(user, request.id).expect(200);
      const deposit = await paid(user, request.id, 'deposit');
      expect(deposit.payment.amountHalalas).toBe(90_000);
      await capture(deposit.payment.id);
      const balance = await paidLater(user, request.id, 'balance');
      expect(balance.payment.amountHalalas).toBe(210_000);
      await capture(balance.payment.id);
      const orderId = await orderOf(request.id);
      const captures = await ledger(orderId, 'capture');
      expect(captures.map((row) => row.amount).sort((x, y) => x - y)).toEqual([
        90_000, 210_000,
      ]);
      const done = followed(orderId);
      await vendorMove(orderId, 'preparing', 'ready', 'collected');
      await done;
      expect((await adminOrder(orderId)).status).toBe('collected');
      expect((await detail(user, request.id)).status).toBe('fulfilled');
      await runPointsFeed([orderId]);
      expect(await earned(orderId)).toEqual([{ points: 3_000 }]);
    });

    it('OCC-12 large → quote: Ex B estimate 1,106,500 (8 × 138,000 + delivery 2,500), no quote; needs_quote for carcasses; no order', async () => {
      const user = await a();
      const large = await created(user, exB(user));
      expect(large).toMatchObject({
        status: 'needs_quote',
        reviewReason: 'carcasses',
        estimateHalalas: 1_106_500,
        quotedHalalas: null,
        quote: null,
        orderId: null,
      });
    });

    it('OCC-13 admin quote: 998,567 with VAT 130,248, deposit 299,570, balance 698,997; one occasion_quoted, audited', async () => {
      const user = await a();
      const large = await created(user, exB(user));
      const res = await quote(large.id);
      expect(res.body).toMatchObject({
        status: 'quoted',
        quotedHalalas: 998_567,
        vatHalalas: 130_248,
        depositHalalas: 299_570,
        balanceHalalas: 698_997,
        lines: [
          { unitPriceHalalas: 118_000, estimateUnitPriceHalalas: 138_000 },
        ],
      });
      expect(await notices(large.id, 'occasion_quoted')).toBe(1);
      expect(
        await prisma.auditLog.count({
          where: { action: 'occasions.request.quoted', entityId: large.id },
        }),
      ).toBe(1);
    });

    it('OCC-14 large accept + pay: 299,570 + 698,997 = 998,567 = order total (items 944,000 + delivery 5,000 + service fee 49,567)', async () => {
      const user = await a();
      const { large, deposit, balance, orderId } = await paidB();
      expect(deposit.payment.amountHalalas).toBe(299_570);
      expect(balance.payment.amountHalalas).toBe(698_997);
      expect(await adminOrder(orderId)).toMatchObject({
        status: 'confirmed',
        subtotalHalalas: 944_000,
        deliveryFeeHalalas: 5_000,
        serviceFeeHalalas: 49_567,
        totalHalalas: 998_567,
        paidHalalas: 998_567,
      });
      expect((await detail(user, large.id)).status).toBe('scheduled');
    });

    it('OCC-15 quote expiry: at D+2 09:01 accept is OCCASION_QUOTE_EXPIRED, the job leaves it expired with one occasion_expired; request-change → needs_quote', async () => {
      const user = await a();
      const request = await quotedA(user);
      clock.set(riyadh(day(2), '09:01'));
      const first = await accept(user, request.id).expect(409);
      expect(codeOf(first.body)).toBe('OCCASION_QUOTE_EXPIRED');
      await expireQuotes();
      expect((await detail(user, request.id)).status).toBe('expired');
      // The accept expired the request itself: one notice in all, not one per path.
      expect(await notices(request.id, 'occasion_expired')).toBe(1);
      const again = await accept(user, request.id).expect(409);
      expect(codeOf(again.body)).toBe('OCCASION_QUOTE_EXPIRED');
      const changed = await requestChange(user, request.id).expect(200);
      expect((changed.body as Detail).status).toBe('needs_quote');
    });

    it('OCC-16 quote expiry boundary: accepted at D+2 08:59:59.999; exactly at quoteExpiresAt OCCASION_QUOTE_EXPIRED', async () => {
      const user = await a();
      const early = await quotedA(user);
      const late = await quotedA(user);
      clock.set(riyadh(day(2), '08:59:59.999'));
      const ok = await accept(user, early.id).expect(200);
      expect((ok.body as Detail).status).toBe('accepted');
      clock.set(riyadh(day(2), '09:00:00.000'));
      const refused = await accept(user, late.id).expect(409);
      expect(codeOf(refused.body)).toBe('OCCASION_QUOTE_EXPIRED');
    });

    it('OCC-17a cook line (money and pickup): Ex C 72,625 card + 217,875 cash = 290,500, VAT 37,891, items 96,000 × 3, codHalalas 217,875; pickup FULFILMENT_NOT_SUPPORTED', async () => {
      const user = await a();
      await prisma.occasionSettings.update({
        where: { singleton: true },
        data: { depositPct: 25 },
      });
      const res = await submit(user, exC(user));
      expect({ status: res.status, code: codeOf(res.body) }).toEqual({
        status: 201,
        code: undefined,
      });
      const request = res.body as Detail;
      expect(request).toMatchObject({
        quotedHalalas: 290_500,
        vatHalalas: 37_891,
        depositHalalas: 72_625,
        balanceHalalas: 217_875,
        lines: [
          {
            unitPriceHalalas: 90_000,
            cookExtraHalalas: 18_000,
            totalHalalas: 288_000,
          },
        ],
      });
      await accept(user, request.id).expect(200);
      const deposit = await paid(user, request.id, 'deposit');
      expect(deposit.payment.amountHalalas).toBe(72_625);
      await capture(deposit.payment.id);
      const cod = await balanceCod(user, request.id).expect(200);
      expect(cod.body).toMatchObject({
        status: 'scheduled',
        balanceMethod: 'cod',
      });
      const orderId = await orderOf(request.id);
      const order = await adminOrder(orderId);
      expect(order).toMatchObject({
        totalHalalas: 290_500,
        vatHalalas: 37_891,
        paidHalalas: 72_625,
        cashToCollectHalalas: 217_875,
      });
      expect(
        order.items.map((item) => [
          item.unitPriceHalalas,
          item.quantity,
          item.cook?.id,
        ]),
      ).toEqual([[96_000, 3, mandiId]]);
      expect(
        (await prisma.order.findUniqueOrThrow({ where: { id: orderId } }))
          .codHalalas,
      ).toBe(217_875n);
      const pickup = await submit(
        user,
        exC(user, { fulfilment: 'pickup', addressId: undefined }),
      ).expect(422);
      expect(codeOf(pickup.body)).toBe('FULFILMENT_NOT_SUPPORTED');
    });

    it('OCC-17b cook line, kitchen side: confirmed on the deposit → 1 job at K1 naming the occasion type; the kitchen takes it to ready; the shipment leaves from K1 with 217,875 cash; delivered → fulfilled', async () => {
      const user = await a();
      await prisma.occasionSettings.update({
        where: { singleton: true },
        data: { depositPct: 25 },
      });
      const request = (await submit(user, exC(user)).expect(201))
        .body as Detail;
      await accept(user, request.id).expect(200);
      const deposit = await paid(user, request.id, 'deposit');
      await capture(deposit.payment.id);
      await balanceCod(user, request.id).expect(200);
      const orderId = await orderOf(request.id);
      expect((await adminOrder(orderId)).status).toBe('confirmed');
      // The job's id is on no customer answer (S07): read it from its row.
      const jobs = await prisma.cookingJob.findMany({
        where: { orderId },
        select: { id: true },
      });
      expect(jobs).toHaveLength(1);
      const jobId = jobs[0]?.id ?? '';
      const type = await prisma.occasionType.findUniqueOrThrow({
        where: { id: aqiqahId },
        select: { nameAr: true, nameEn: true },
      });
      const occasionTypeName = { ar: type.nameAr, en: type.nameEn };
      const job = await http()
        .get(`/v1/admin/cooking-jobs/${jobId}`)
        .set(...bearer(await admin()))
        .expect(200);
      expect(job.body).toMatchObject({
        status: 'assigned',
        orderId,
        orderType: 'occasion',
        kitchen: { id: kitchenId },
        quantity: 3,
        occasionTypeName,
      });
      const phone = suite.phone('occ-17b-cook');
      await http()
        .post(`/v1/admin/kitchens/${kitchenId}/users`)
        .set(...bearer(suiteAdmin))
        .send({ name: 'سالم العتيبي', phone })
        .expect(201);
      const cook = await suite.signIn(phone, 'kitchen');
      const seen = await http()
        .get(`/v1/kitchen/jobs/${jobId}`)
        .set(...bearer(cook))
        .expect(200);
      expect(seen.body).toMatchObject({ id: jobId, occasionTypeName });
      await startPreparing(await admin(), orderId, 'admin').expect(200);
      await http()
        .post(`/v1/admin/cooking-jobs/${jobId}/meat-sent`)
        .set(...bearer(await admin()))
        .send({ courierName: 'فهد', courierPhone: '0500000001' })
        .expect(200);
      for (const action of ['received', 'cooking', 'ready'])
        await http()
          .post(`/v1/kitchen/jobs/${jobId}/${action}`)
          .set(...bearer(cook))
          .send()
          .expect(200);
      const shipments = await prisma.shipment.findMany({
        where: { orderId },
        select: { id: true, codAmountHalalas: true, pickupPoint: true },
      });
      expect(shipments).toHaveLength(1);
      expect(shipments[0]).toMatchObject({
        codAmountHalalas: 217_875n,
        pickupPoint: { kind: 'kitchen', id: kitchenId },
      });
      const shipmentId = shipments[0]?.id ?? '';
      await http()
        .post(`/v1/admin/shipments/${shipmentId}/assign`)
        .set(...bearer(await admin()))
        .send({ courierName: 'أبو فهد', courierPhone: '+966500000003' })
        .expect(200);
      const done = followed(orderId);
      for (const status of ['picked_up', 'in_transit', 'delivered'])
        await http()
          .post(`/v1/admin/shipments/${shipmentId}/status`)
          .set(...bearer(await admin()))
          .send({ status })
          .expect(200);
      await done;
      expect((await adminOrder(orderId)).status).toBe('delivered');
      expect((await detail(user, request.id)).status).toBe('fulfilled');
      const after = await http()
        .get(`/v1/admin/cooking-jobs/${jobId}`)
        .set(...bearer(await admin()))
        .expect(200);
      expect((after.body as { status: string }).status).toBe('picked_up');
    });

    it('OCC-18 capacity: 19 of 20 held on D+5, the first deposit for 2 is DAY_FULL; no payment, no order; still accepted', async () => {
      const user = await a();
      const request = await acceptedA(user);
      await hold(19);
      const res = await pay(user, request.id, 'deposit').expect(409);
      expect(codeOf(res.body)).toBe('DAY_FULL');
      expect(
        await prisma.order.count({ where: { occasionRequestId: request.id } }),
      ).toBe(0);
      expect(
        await prisma.payment.count({
          where: { order: { occasionRequestId: request.id } },
        }),
      ).toBe(0);
      expect((await detail(user, request.id)).status).toBe('accepted');
      expect(await booked()).toBe(19);
    });

    it('OCC-19 capacity race: 18 held, A and B pay a first deposit for 2 at once: one order and one payment; the loser DAY_FULL, charged nothing', async () => {
      const [userA, userB] = [await a(), await b()];
      const requestA = await acceptedA(userA);
      const requestB = await acceptedA(userB);
      await hold(18);
      const answers = await Promise.all([
        pay(userA, requestA.id, 'deposit'),
        pay(userB, requestB.id, 'deposit'),
      ]);
      expect(answers.map((res) => res.status).sort()).toEqual([200, 409]);
      const loser = answers.find((res) => res.status === 409);
      expect(codeOf(loser?.body)).toBe('DAY_FULL');
      const ids = [requestA.id, requestB.id];
      const orders = await prisma.order.findMany({
        where: { occasionRequestId: { in: ids } },
        select: { id: true, status: true },
      });
      expect(orders.map((o) => o.status)).toEqual(['pending_payment']);
      expect(
        await prisma.payment.count({
          where: { order: { occasionRequestId: { in: ids } } },
        }),
      ).toBe(1);
      expect((await detail(userA, requestA.id)).status).toBe('accepted');
      expect((await detail(userB, requestB.id)).status).toBe('accepted');
      expect(await booked()).toBe(20);
    });
  });

  // ================================================ cancellation at every stage

  describe('cancellation at every stage', () => {
    it('OCC-20 before quote (customer): needs_quote cancelled by the customer; nothing paid or refunded; no order', async () => {
      const user = await a();
      const large = await created(user, exB(user));
      const res = await cancel(user, large.id).expect(200);
      expect(res.body).toMatchObject({
        status: 'cancelled',
        cancelledBy: 'customer',
        orderId: null,
      });
      expect(
        await prisma.order.count({ where: { occasionRequestId: large.id } }),
      ).toBe(0);
    });

    it('OCC-21 after quote, not accepted: refundOnCancelHalalas 0, cancelled; accept afterwards OCCASION_ACTION_NOT_ALLOWED', async () => {
      const user = await a();
      const request = await quotedA(user);
      expect((await detail(user, request.id)).refundOnCancelHalalas).toBe(0);
      const res = await cancel(user, request.id).expect(200);
      expect((res.body as Detail).status).toBe('cancelled');
      const late = await accept(user, request.id).expect(409);
      expect(codeOf(late.body)).toBe('OCCASION_ACTION_NOT_ALLOWED');
    });

    it('OCC-22 deposit initiated, not captured: the cancel refunds 0; the late capture 90,750 is refunded whole (late_capture + ledger refund); carcasses released', async () => {
      const user = await a();
      const { request, deposit, orderId } = await depositStarted(user);
      const done = followed(orderId);
      const res = await cancel(user, request.id).expect(200);
      expect((res.body as Detail).status).toBe('cancelled');
      await done;
      expect(await orderRefunds(orderId)).toEqual([]);
      expect((await adminOrder(orderId)).status).toBe('cancelled');
      expect(await booked()).toBe(0);
      await capture(deposit.payment.id);
      const refunds = await prisma.refund.findMany({
        where: { paymentId: deposit.payment.id },
        select: { amountHalalas: true, reason: true },
      });
      expect(refunds).toEqual([
        { amountHalalas: 90_750n, reason: 'late_capture' },
      ]);
      expect(await ledger(orderId, 'refund')).toEqual([
        { amount: 90_750, paymentId: deposit.payment.id },
      ]);
    });

    it('OCC-23 after deposit (customer): quote 90,750; one order_refunds row on the deposit; ledger capture and refund 90,750, net 0; carcasses released once', async () => {
      const user = await a();
      const { request, deposit, orderId } = await depositPaid(user);
      const quoted = await cancellationQuote(user, orderId).expect(200);
      expect((quoted.body as { refundHalalas: number }).refundHalalas).toBe(
        90_750,
      );
      expect((await detail(user, request.id)).refundOnCancelHalalas).toBe(
        90_750,
      );
      const done = followed(orderId);
      await cancel(user, request.id, { refundTo: 'card' }).expect(200);
      await done;
      expect(await orderRefunds(orderId)).toEqual([
        {
          amountHalalas: 90_750,
          destination: 'original',
          paymentId: deposit.payment.id,
        },
      ]);
      await sendCardRefunds();
      expect(await ledger(orderId, 'capture')).toEqual([
        { amount: 90_750, paymentId: deposit.payment.id },
      ]);
      expect(await ledger(orderId, 'refund')).toEqual([
        { amount: 90_750, paymentId: deposit.payment.id },
      ]);
      expect((await adminOrder(orderId)).status).toBe('cancelled');
      expect((await detail(user, request.id)).status).toBe('cancelled');
      expect(await booked()).toBe(0);
      expect(
        await prisma.idempotencyKey.count({
          where: { operation: 'occasion-release', key: orderId },
        }),
      ).toBe(1);
    });

    it('OCC-25 after balance (customer): refundable 302,500 as 211,750 on the balance then 90,750 on the deposit; 2 ledger refunds; net 0; released', async () => {
      const user = await a();
      const { request, deposit, balance, orderId } = await fullyPaid(user);
      const quoted = await cancellationQuote(user, orderId).expect(200);
      expect((quoted.body as { refundHalalas: number }).refundHalalas).toBe(
        302_500,
      );
      const done = followed(orderId);
      await cancel(user, request.id, { refundTo: 'card' }).expect(200);
      await done;
      expect(
        (await orderRefunds(orderId)).sort(
          (x, y) => y.amountHalalas - x.amountHalalas,
        ),
      ).toEqual([
        {
          amountHalalas: 211_750,
          destination: 'original',
          paymentId: balance.payment.id,
        },
        {
          amountHalalas: 90_750,
          destination: 'original',
          paymentId: deposit.payment.id,
        },
      ]);
      await sendCardRefunds();
      const refunds = await ledger(orderId, 'refund');
      expect(refunds.reduce((sum, row) => sum + row.amount, 0)).toBe(302_500);
      expect(refunds).toHaveLength(2);
      expect((await detail(user, request.id)).status).toBe('cancelled');
      expect((await adminOrder(orderId)).status).toBe('cancelled');
      expect(await booked()).toBe(0);
    });

    it('OCC-26 after balance, to wallet: wallet +302,500 in one order_refund movement; no card refund; ledger still 2 captures', async () => {
      const user = await a();
      const { request, orderId } = await fullyPaid(user);
      const done = followed(orderId);
      await cancel(user, request.id, { refundTo: 'wallet' }).expect(200);
      await done;
      const movements = await prisma.walletTransaction.findMany({
        where: { orderId, kind: 'order_refund' },
        select: { amountHalalas: true },
      });
      expect(movements).toEqual([{ amountHalalas: 302_500 }]);
      expect(
        (await orderRefunds(orderId)).filter(
          (r) => r.destination === 'original',
        ),
      ).toEqual([]);
      expect(await ledger(orderId, 'capture')).toHaveLength(2);
      expect(await ledger(orderId, 'refund')).toEqual([]);
      expect((await detail(user, request.id)).status).toBe('cancelled');
      expect(await booked()).toBe(0);
    });

    it('OCC-27 after full payment: one card refund row 302,500 on the full payment; request and order cancelled', async () => {
      const user = await a();
      const { request, full, orderId } = await paidInFull();
      const done = followed(orderId);
      await cancel(user, request.id, { refundTo: 'card' }).expect(200);
      await done;
      expect(await orderRefunds(orderId)).toEqual([
        {
          amountHalalas: 302_500,
          destination: 'original',
          paymentId: full.payment.id,
        },
      ]);
      expect((await detail(user, request.id)).status).toBe('cancelled');
      expect((await adminOrder(orderId)).status).toBe('cancelled');
    });

    it('OCC-28 after preparing (customer): CANCEL_NOT_ALLOWED on the occasions and orders routes; refundOnCancelHalalas null; scheduled / preparing', async () => {
      const user = await a();
      const { request, orderId } = await fullyPaid(user);
      await vendorMove(orderId, 'preparing');
      expect((await detail(user, request.id)).refundOnCancelHalalas).toBeNull();
      const viaOccasion = await cancel(user, request.id, {
        refundTo: 'card',
      }).expect(409);
      expect(codeOf(viaOccasion.body)).toBe('CANCEL_NOT_ALLOWED');
      const viaOrder = await orderCancel(user, orderId).expect(409);
      expect(codeOf(viaOrder.body)).toBe('CANCEL_NOT_ALLOWED');
      expect(await orderRefunds(orderId)).toEqual([]);
      expect((await detail(user, request.id)).status).toBe('scheduled');
      expect((await adminOrder(orderId)).status).toBe('preparing');
    });

    it('OCC-29 after preparing (admin, full): 302,500 back as 211,750 balance + 90,750 deposit; carcasses not released; cancelled by admin', async () => {
      const user = await a();
      const { request, deposit, balance, orderId } = await fullyPaid(user);
      await vendorMove(orderId, 'preparing');
      const done = followed(orderId);
      await adminCancel(orderId);
      await done;
      expect(
        (await orderRefunds(orderId)).sort(
          (x, y) => y.amountHalalas - x.amountHalalas,
        ),
      ).toEqual([
        {
          amountHalalas: 211_750,
          destination: 'original',
          paymentId: balance.payment.id,
        },
        {
          amountHalalas: 90_750,
          destination: 'original',
          paymentId: deposit.payment.id,
        },
      ]);
      expect(await booked()).toBe(2);
      expect(await detail(user, request.id)).toMatchObject({
        status: 'cancelled',
        cancelledBy: 'admin',
      });
      expect((await adminOrder(orderId)).status).toBe('cancelled');
    });

    it('OCC-30 after dispatch (admin, partial): 500,000 on the balance payment, 0 on the deposit; 498,567 left; balance part refunded 500,000; carcasses kept', async () => {
      const user = await a();
      const { large, balance, orderId } = await paidB();
      await vendorMove(
        orderId,
        'preparing',
        'ready',
        'picked_up',
        'out_for_delivery',
      );
      const before = await booked();
      const done = followed(orderId);
      await adminCancel(orderId, { refundHalalas: 500_000 });
      await done;
      expect(await orderRefunds(orderId)).toEqual([
        {
          amountHalalas: 500_000,
          destination: 'original',
          paymentId: balance.payment.id,
        },
      ]);
      const order = await adminOrder(orderId);
      expect(order).toMatchObject({
        status: 'cancelled',
        refundableHalalas: 498_567,
      });
      const shown = await detail(user, large.id);
      expect(shown.status).toBe('cancelled');
      expect(
        shown.payments.map((p) => [p.part, p.amountHalalas, p.refundedHalalas]),
      ).toEqual([
        ['deposit', 299_570, 0],
        ['balance', 698_997, 500_000],
      ]);
      expect(await booked()).toBe(before);
    });

    it('OCC-31 admin over-refund: 998,568 on Ex B out for delivery is REFUND_EXCEEDS_PAID; nothing moves', async () => {
      const { orderId } = await paidB();
      await vendorMove(
        orderId,
        'preparing',
        'ready',
        'picked_up',
        'out_for_delivery',
      );
      const res = await adminCancel(orderId, { refundHalalas: 998_568 }, 422);
      expect(codeOf(res.body)).toBe('REFUND_EXCEEDS_PAID');
      expect(await orderRefunds(orderId)).toEqual([]);
      expect((await adminOrder(orderId)).status).toBe('out_for_delivery');
    });

    it('OCC-32 admin cancel before deposit: reject from quoted cancels with one occasion_rejected; with the deposit initiated it cancels the order too and a late capture of 90,750 is refunded whole to the same card; after the capture 409 OCCASION_ACTION_NOT_ALLOWED', async () => {
      const user = await a();
      const request = await quotedA(user);
      const res = await reject(request.id);
      expect(res.body).toMatchObject({
        status: 'cancelled',
        cancelledBy: 'admin',
        cancelReason: 'لا يتوفر العدد في هذا التاريخ',
      });
      expect(await notices(request.id, 'occasion_rejected')).toBe(1);
      // #858 (manager 2026-12-24): reject cancels the waiting order first.
      const started = await depositStarted(user);
      const done = followed(started.orderId);
      const initiated = await reject(started.request.id);
      expect(initiated.body).toMatchObject({
        status: 'cancelled',
        cancelledBy: 'admin',
      });
      await done;
      expect((await adminOrder(started.orderId)).status).toBe('cancelled');
      await capture(started.deposit.payment.id);
      expect(
        await prisma.refund.findMany({
          where: { paymentId: started.deposit.payment.id },
          select: { amountHalalas: true, reason: true },
        }),
      ).toEqual([{ amountHalalas: 90_750n, reason: 'late_capture' }]);
      expect(await ledger(started.orderId, 'refund')).toEqual([
        { amount: 90_750, paymentId: started.deposit.payment.id },
      ]);
      const paidUp = await depositPaid(user);
      const captured = await reject(paidUp.request.id, 409);
      expect(captured.body).toMatchObject({
        code: 'OCCASION_ACTION_NOT_ALLOWED',
        details: { status: 'deposit_paid', action: 'reject' },
      });
      expect((await detail(user, paidUp.request.id)).status).toBe(
        'deposit_paid',
      );
    });

    it('OCC-33 after delivery: occasions cancel OCCASION_ACTION_NOT_ALLOWED, customer order cancel CANCEL_NOT_ALLOWED, admin order cancel ORDER_TRANSITION_NOT_ALLOWED, all 409; nothing refunded', async () => {
      const user = await a();
      const { request, orderId } = await deliveredA(user);
      const viaOccasion = await cancel(user, request.id, {
        refundTo: 'card',
      }).expect(409);
      expect(codeOf(viaOccasion.body)).toBe('OCCASION_ACTION_NOT_ALLOWED');
      const viaOrder = await orderCancel(user, orderId).expect(409);
      expect(codeOf(viaOrder.body)).toBe('CANCEL_NOT_ALLOWED');
      const viaAdmin = await adminCancel(orderId, {}, 409);
      expect(codeOf(viaAdmin.body)).toBe('ORDER_TRANSITION_NOT_ALLOWED');
      expect(await orderRefunds(orderId)).toEqual([]);
      expect((await adminOrder(orderId)).status).toBe('delivered');
      expect((await detail(user, request.id)).status).toBe('fulfilled');
    });

    it('OCC-34 refund after a return → points: delivery_failed → returned by the admin, then the whole 302,500 to the card (211,750 balance + 90,750 deposit); the order stays returned, the request cancelled by the admin with its carcasses still counted; no points earned and none taken back', async () => {
      const user = await a();
      const { request, orderId, deposit, balance } = await returnedA(user);
      expect(await detail(user, request.id)).toMatchObject({
        status: 'cancelled',
        cancelledBy: 'admin',
      });
      expect(await booked()).toBe(2);
      await runPointsFeed([orderId]);
      const res = await refundOrder(orderId);
      expect({ status: res.status, code: codeOf(res.body) }).toEqual({
        status: 200,
        code: undefined,
      });
      expect((res.body as Order).status).toBe('returned');
      expect(await refundRows(orderId)).toEqual([
        {
          amountHalalas: 211_750,
          destination: 'original',
          paymentId: balance.payment.id,
        },
        {
          amountHalalas: 90_750,
          destination: 'original',
          paymentId: deposit.payment.id,
        },
      ]);
      await sendCardRefunds();
      await runPointsFeed([orderId]);
      await runPointsFeed([orderId]);
      expect(await earned(orderId)).toEqual([]);
      expect(await reversed(orderId)).toBe(0);
      expect((await adminOrder(orderId)).status).toBe('returned');
    });
  });

  // ====================================== balance options, unpaid balance, timeout

  describe('balance options, unpaid balance, timeout', () => {
    it('OCC-35 balance by COD, allowed: cash 211,750 to collect, prepared on the cash part, delivered; paid 302,500; scheduled (cod) → fulfilled', async () => {
      const user = await a();
      const { request, orderId } = await depositPaid(user);
      const cod = await balanceCod(user, request.id).expect(200);
      expect(cod.body).toMatchObject({
        status: 'scheduled',
        balanceMethod: 'cod',
      });
      expect(await adminOrder(orderId)).toMatchObject({
        cashToCollectHalalas: 211_750,
        paidHalalas: 90_750,
      });
      expect(
        (await prisma.order.findUniqueOrThrow({ where: { id: orderId } }))
          .codHalalas,
      ).toBe(211_750n);
      const done = followed(orderId);
      await vendorMove(
        orderId,
        'preparing',
        'ready',
        'picked_up',
        'out_for_delivery',
        'delivered',
      );
      await done;
      const shipments = await prisma.shipment.findMany({
        where: { orderId },
        select: { codAmountHalalas: true },
      });
      expect(shipments).toEqual([{ codAmountHalalas: 211_750n }]);
      expect(await adminOrder(orderId)).toMatchObject({
        status: 'delivered',
        paidHalalas: 302_500,
      });
      expect(await ledger(orderId, 'capture')).toEqual([
        { amount: 90_750, paymentId: expect.any(String) as string },
      ]);
      expect(await detail(user, request.id)).toMatchObject({
        status: 'fulfilled',
        balanceMethod: 'cod',
      });
    });

    it('OCC-36 balance by COD, not allowed: without `occasion` in the COD types, and over a 200,000 cap, PAYMENT_METHOD_NOT_AVAILABLE; still deposit_paid, no cod offered', async () => {
      const user = await a();
      const { request } = await depositPaid(user);
      const patchCod = async (cod: object) =>
        http()
          .patch('/v1/admin/settings/operations')
          .set(...bearer(await admin()))
          .send({
            cod: {
              enabled: true,
              maxOrderHalalas: null,
              allowedOrderTypes: SEED_COD_TYPES.filter((t) => t !== 'occasion'),
              confirmation: 'review',
              ...cod,
            },
          })
          .expect(200);
      for (const cod of [
        {},
        { maxOrderHalalas: 200_000, allowedOrderTypes: SEED_COD_TYPES },
      ]) {
        await patchCod(cod);
        const res = await balanceCod(user, request.id).expect(422);
        expect(codeOf(res.body)).toBe('PAYMENT_METHOD_NOT_AVAILABLE');
        const shown = await detail(user, request.id);
        expect(shown.status).toBe('deposit_paid');
        expect(shown.paymentMethods).not.toContain('cod');
      }
    });

    it('OCC-37 COD deposit refused: pay {deposit, cod} is VALIDATION_FAILED on method', async () => {
      const user = await a();
      const request = await acceptedA(user);
      const res = await pay(
        user,
        request.id,
        'deposit',
        randomUUID(),
        'cod',
      ).expect(400);
      expect(res.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [expect.objectContaining({ field: 'method' })],
      });
      expect(
        await prisma.order.count({ where: { occasionRequestId: request.id } }),
      ).toBe(0);
    });

    it('OCC-38 balance unpaid at the due date: at D+4 00:01 overdue in the admin list and counts, one occasion_balance_overdue (push + SMS), a timeline row; preparing OCCASION_BALANCE_UNPAID', async () => {
      const user = await a();
      const { request, orderId } = await depositPaid(user);
      clock.set(riyadh(day(4), '00:01'));
      await balanceDueJob();
      const list = (
        await http()
          .get('/v1/admin/occasions')
          .query({ balanceOverdue: true, limit: 50 })
          .set(...bearer(await admin()))
          .expect(200)
      ).body as { items: Summary[] };
      expect(list.items.find((item) => item.id === request.id)).toMatchObject({
        balanceOverdue: true,
      });
      const counts = (
        await http()
          .get('/v1/admin/occasions/counts')
          .set(...bearer(await admin()))
          .expect(200)
      ).body as { balanceOverdue: number };
      expect(counts.balanceOverdue).toBeGreaterThanOrEqual(1);
      expect(await notices(request.id, 'occasion_balance_overdue')).toBe(1);
      expect(
        channelsOf(await materialized(request.id, 'occasion_balance_overdue')),
      ).toEqual(['push', 'sms']);
      const shown = await detail(user, request.id);
      expect(shown.timeline.map((entry) => entry.kind)).toContain(
        'balance_overdue',
      );
      for (const [actor, audience] of [
        [await v1(), 'vendor'],
        [await admin(), 'admin'],
      ] as const) {
        const res = await startPreparing(actor, orderId, audience).expect(409);
        expect(codeOf(res.body)).toBe('OCCASION_BALANCE_UNPAID');
      }
      expect((await adminOrder(orderId)).status).toBe('confirmed');
      expect(shown.status).toBe('deposit_paid');
    });

    it('OCC-39 balance-due boundaries: nothing at D+2 23:59; occasion_balance_due (push + SMS) at D+3 00:00; no overdue at D+3 23:59; overdue at D+4 00:00; a rerun sends nothing twice', async () => {
      const user = await a();
      const { request } = await depositPaid(user);
      const count = async () => ({
        due: await notices(request.id, 'occasion_balance_due'),
        overdue: await notices(request.id, 'occasion_balance_overdue'),
      });
      clock.set(riyadh(day(2), '23:59'));
      await balanceDueJob();
      expect(await count()).toEqual({ due: 0, overdue: 0 });
      clock.set(riyadh(day(3), '00:00'));
      await balanceDueJob();
      expect(await count()).toEqual({ due: 1, overdue: 0 });
      expect(
        channelsOf(await materialized(request.id, 'occasion_balance_due')),
      ).toEqual(['push', 'sms']);
      clock.set(riyadh(day(3), '23:59'));
      await balanceDueJob();
      expect((await count()).overdue).toBe(0);
      clock.set(riyadh(day(4), '00:00'));
      await balanceDueJob();
      await balanceDueJob();
      expect(await count()).toEqual({ due: 1, overdue: 1 });
    });

    it('OCC-40 payment timeout never cancels: a balance attempt abandoned 16 minutes; the order-expiry jobs keep it confirmed without expiry; deposit 90,750 kept', async () => {
      const user = await a();
      const { request, orderId } = await depositPaid(user);
      await paidLater(user, request.id, 'balance');
      clock.set(new Date(clock.now().getTime() + 16 * 60_000));
      await app.get(ExpireOrderUseCase).execute(orderId);
      await app.get(ExpireOrdersForDayUseCase).execute(platformVendorId, EVENT);
      expect(await adminOrder(orderId)).toMatchObject({
        status: 'confirmed',
        expiresAt: null,
        paidHalalas: 90_750,
      });
      expect(await ledger(orderId, 'capture')).toHaveLength(1);
      expect(await orderRefunds(orderId)).toEqual([]);
      expect((await detail(user, request.id)).status).toBe('deposit_paid');
    });

    it('OCC-41 abandoned deposit session: the order job leaves it held; a retry reuses the order; each new key cancels the unpaid attempt for a new one, whatever the method (#959); quote expiry cancels and releases with one occasion_expired', async () => {
      const user = await a();
      const { request, orderId } = await depositStarted(user);
      clock.set(new Date(DEFAULT.getTime() + 16 * 60_000));
      await app.get(ExpireOrderUseCase).execute(orderId);
      await app.get(ExpireOrdersForDayUseCase).execute(platformVendorId, EVENT);
      expect((await adminOrder(orderId)).status).toBe('pending_payment');
      expect(await booked()).toBe(2);
      expect((await detail(user, request.id)).status).toBe('accepted');
      clock.set(new Date(DEFAULT.getTime() + 21 * 60_000));
      await paid(user, request.id, 'deposit');
      expect(await orderOf(request.id)).toBe(orderId);
      const attempts = await paymentsOf(orderId);
      expect(attempts).toHaveLength(2);
      const open = attempts[1];
      expect(open?.status).toBe('initiated');
      const again = await paid(user, request.id, 'deposit');
      expect(again.payment.id).not.toBe(open?.id);
      const soon = (
        await pay(user, request.id, 'deposit', randomUUID(), 'card').expect(200)
      ).body as Paid;
      expect(soon.payment.nextAction).not.toBeNull();
      expect(
        Object.fromEntries(
          (await paymentsOf(orderId)).map((p) => [p.id, p.status]),
        ),
      ).toMatchObject({
        [open?.id ?? '']: 'cancelled',
        [again.payment.id]: 'cancelled',
        [soon.payment.id]: 'initiated',
      });
      expect(await paymentsOf(orderId)).toHaveLength(4);
      expect(await ledger(orderId, 'capture')).toEqual([]);
      clock.set(riyadh(day(2), '09:00'));
      const done = followed(orderId);
      await expireQuotes();
      await done;
      expect((await detail(user, request.id)).status).toBe('expired');
      expect((await adminOrder(orderId)).status).toBe('cancelled');
      expect(await booked()).toBe(0);
      expect(await notices(request.id, 'occasion_expired')).toBe(1);
    });

    it('OCC-42 reminders: at D+2 09:00 one occasion_reminder_d3 (push only), at D+4 09:00 one occasion_reminder_d1 (push + SMS) with the §10 texts; none for a cancelled request', async () => {
      const user = await a();
      const { request } = await fullyPaid(user);
      const other = await b();
      const gone = await fullyPaid(other);
      await cancel(other, gone.request.id, { refundTo: 'card' }).expect(200);
      clock.set(riyadh(day(2), '09:00'));
      await remindersJob();
      expect(await notices(request.id, 'occasion_reminder_d3')).toBe(1);
      const d3 = await materialized(request.id, 'occasion_reminder_d3');
      expect(channelsOf(d3)).toEqual(['push']);
      expect(d3.map((row) => [row.bodyAr, row.bodyEn])).toEqual([
        [
          `باقي 3 أيام على مناسبتك، طلبك ${request.number} في الموعد`,
          `3 days to your occasion. Order ${request.number} is on schedule.`,
        ],
      ]);
      clock.set(riyadh(day(4), '09:00'));
      await remindersJob();
      await remindersJob();
      expect(await notices(request.id, 'occasion_reminder_d1')).toBe(1);
      const d1 = await materialized(request.id, 'occasion_reminder_d1');
      expect(channelsOf(d1)).toEqual(['push', 'sms']);
      expect(d1.map((row) => [row.bodyAr, row.bodyEn])).toEqual([
        [
          'مناسبتك بكرة، نوصل بين 12:00 و14:00',
          'Your occasion is tomorrow. We arrive between 12:00 and 14:00.',
        ],
      ]);
      expect(await notices(gone.request.id, 'occasion_reminder_d3')).toBe(0);
      expect(await notices(gone.request.id, 'occasion_reminder_d1')).toBe(0);
    });
  });

  // ============================================== idempotency and concurrency

  describe('idempotency and concurrency', () => {
    it('OCC-50 double pay, same key: the same response twice, exactly one payment row and one order, one provider session (the same id)', async () => {
      const user = await a();
      const request = await acceptedA(user);
      const key = randomUUID();
      const first = await pay(user, request.id, 'deposit', key).expect(200);
      const orderId = await orderOf(request.id);
      const sessionOf = () =>
        prisma.payment.findMany({
          where: { orderId },
          select: { id: true, providerRef: true },
        });
      const before = await sessionOf();
      const second = await pay(user, request.id, 'deposit', key).expect(200);
      expect(second.body).toEqual(first.body);
      const after = await sessionOf();
      expect(after).toHaveLength(1);
      expect(after).toEqual(before);
      expect(after[0]?.providerRef).not.toBeNull();
      expect(
        fake.calls.filter(
          (call) =>
            call.operation === 'create' && call.paymentId === after[0]?.id,
        ),
      ).toHaveLength(1);
      expect(
        await prisma.order.count({ where: { occasionRequestId: request.id } }),
      ).toBe(1);
      expect((await detail(user, request.id)).status).toBe('accepted');
    });

    it('OCC-51 same key, other body: deposit then full under one key is IDEMPOTENCY_KEY_REUSED; one payment', async () => {
      const user = await a();
      const request = await acceptedA(user);
      const key = randomUUID();
      await pay(user, request.id, 'deposit', key).expect(200);
      const reused = await pay(user, request.id, 'full', key).expect(422);
      expect(codeOf(reused.body)).toBe('IDEMPOTENCY_KEY_REUSED');
      expect(await paymentsOf(await orderOf(request.id))).toHaveLength(1);
      expect((await detail(user, request.id)).status).toBe('accepted');
    });

    it('OCC-52 double pay, two keys: each new key cancels the unpaid attempt for a new one, whatever the method (#959); OCCASION_ACTION_NOT_ALLOWED (pay_deposit) after capture; one captured deposit', async () => {
      const user = await a();
      const { request, deposit, orderId } = await depositStarted(user);
      const same = await paid(user, request.id, 'deposit');
      expect(same.payment.id).not.toBe(deposit.payment.id);
      const card = (
        await pay(user, request.id, 'deposit', randomUUID(), 'card').expect(200)
      ).body as Paid;
      expect(card.payment.id).not.toBe(same.payment.id);
      await capture(card.payment.id);
      const done = await pay(user, request.id, 'deposit').expect(409);
      expect(done.body).toMatchObject({
        code: 'OCCASION_ACTION_NOT_ALLOWED',
        details: { action: 'pay_deposit' },
      });
      expect(
        (await paymentsOf(orderId))
          .filter((p) => p.occasionPart === 'deposit')
          .map((p) => p.status)
          .sort(),
      ).toEqual(['cancelled', 'cancelled', 'captured']);
    });

    it('OCC-53 webhook replay: the same capture event again keeps one ledger capture of 90,750 and one order', async () => {
      const user = await a();
      const { request, deposit, orderId, replay } = await depositPaid(user);
      await replay();
      expect(await ledger(orderId, 'capture')).toEqual([
        { amount: 90_750, paymentId: deposit.payment.id },
      ]);
      expect(
        await prisma.order.count({ where: { occasionRequestId: request.id } }),
      ).toBe(1);
      expect((await detail(user, request.id)).status).toBe('deposit_paid');
    });

    it('OCC-54 balance overpay: pay balance again after OCC-08 is OCCASION_ACTION_NOT_ALLOWED (pay_balance); captures still 302,500', async () => {
      const user = await a();
      const { request, orderId } = await fullyPaid(user);
      const res = await pay(user, request.id, 'balance').expect(409);
      expect(res.body).toMatchObject({
        code: 'OCCASION_ACTION_NOT_ALLOWED',
        details: { action: 'pay_balance' },
      });
      const captures = await ledger(orderId, 'capture');
      expect(captures.reduce((sum, row) => sum + row.amount, 0)).toBe(302_500);
    });

    it('OCC-55 double cancel: the order cancel replayed with its key (302,500 refunded once); after the order-events job the occasions cancel is OCCASION_ACTION_NOT_ALLOWED; its Idempotency-Key rules', async () => {
      const user = await a();
      const { request, orderId } = await fullyPaid(user);
      const key = randomUUID();
      const send = () =>
        http()
          .post(`/v1/customer/orders/${orderId}/cancel`)
          .set(...bearer(user))
          .set('Idempotency-Key', key)
          .send({ reason: 'changed_mind', refundTo: 'card' });
      const done = followed(orderId);
      const first = await send().expect(200);
      await done;
      const again = await send().expect(200);
      expect(again.body).toEqual(first.body);
      const refunds = await orderRefunds(orderId);
      expect(refunds.reduce((sum, row) => sum + row.amountHalalas, 0)).toBe(
        302_500,
      );
      expect(refunds).toHaveLength(2);
      const late = await cancel(user, request.id, { refundTo: 'card' }).expect(
        409,
      );
      expect(codeOf(late.body)).toBe('OCCASION_ACTION_NOT_ALLOWED');
      // The occasions cancel's key rules, as the order cancel's, on a request without an order.
      const other = await quotedA(user);
      const body = { reason: 'تغيّر موعد المناسبة' };
      const otherKey = randomUUID();
      const cancelled = await cancel(user, other.id, body, otherKey).expect(
        200,
      );
      const replayed = await cancel(user, other.id, body, otherKey).expect(200);
      expect(replayed.body).toEqual(cancelled.body);
      const reused = await cancel(
        user,
        other.id,
        { reason: 'سبب ثاني' },
        otherKey,
      ).expect(422);
      expect(codeOf(reused.body)).toBe('IDEMPOTENCY_KEY_REUSED');
      const missing = await http()
        .post(`/v1/customer/occasions/${other.id}/cancel`)
        .set(...bearer(user))
        .send(body)
        .expect(400);
      expect(codeOf(missing.body)).toBe('VALIDATION_FAILED');
    });

    it('OCC-56 cancel vs balance webhook race: in parallel, captured − refunded = 0 at the end; order and request cancelled', async () => {
      const user = await a();
      const { request, orderId } = await depositPaid(user);
      const balance = await paidLater(user, request.id, 'balance');
      const done = followed(orderId);
      const [cancelled] = await Promise.all([
        cancel(user, request.id, { refundTo: 'card' }),
        capture(balance.payment.id),
      ]);
      expect(cancelled.status).toBe(200);
      await done;
      await sendCardRefunds();
      const payments = await paymentsOf(orderId);
      const captured = payments
        .filter((p) => p.status === 'captured' || p.status === 'refunded')
        .reduce((sum, p) => sum + Number(p.amountHalalas), 0);
      const refunded =
        (await orderRefunds(orderId)).reduce(
          (sum, r) => sum + r.amountHalalas,
          0,
        ) +
        (
          await prisma.refund.findMany({
            where: { payment: { orderId } },
            select: { amountHalalas: true },
          })
        ).reduce((sum, r) => sum + Number(r.amountHalalas), 0);
      expect(captured - refunded).toBe(0);
      expect((await adminOrder(orderId)).status).toBe('cancelled');
      expect((await detail(user, request.id)).status).toBe('cancelled');
    });

    it('OCC-57 admin money timeline: 2 payment_captured (deposit 90,750, balance 211,750) and 2 refund_created, each once; sums match the ledger and refunds; the request timeline has no amounts', async () => {
      const user = await a();
      const { request, orderId } = await fullyPaid(user);
      const done = followed(orderId);
      await cancel(user, request.id, { refundTo: 'card' }).expect(200);
      await done;
      const timeline = (await adminOrder(orderId)).timeline;
      const captured = timeline.filter((t) => t.kind === 'payment_captured');
      expect(
        captured.map((t) => [t.occasionPart, t.amountHalalas]).sort(),
      ).toEqual([
        ['balance', 211_750],
        ['deposit', 90_750],
      ]);
      const refunded = timeline.filter((t) => t.kind === 'refund_created');
      expect(
        refunded.map((t) => t.amountHalalas ?? 0).sort((x, y) => x - y),
      ).toEqual([90_750, 211_750]);
      const sum = (rows: { amountHalalas: number | null }[]) =>
        rows.reduce((total, row) => total + (row.amountHalalas ?? 0), 0);
      expect(sum(captured)).toBe(
        (await ledger(orderId, 'capture')).reduce(
          (total, row) => total + row.amount,
          0,
        ),
      );
      expect(sum(refunded)).toBe(
        (await orderRefunds(orderId)).reduce(
          (total, row) => total + row.amountHalalas,
          0,
        ),
      );
      const requestTimeline = (await adminDetail(request.id)).timeline;
      expect(requestTimeline.length).toBeGreaterThan(0);
      for (const entry of requestTimeline)
        expect(entry).not.toHaveProperty('amountHalalas');
    });

    it('OCC-58 finance reports: a returned order refunded in full on D+6 is in neither VAT column (output 0, given back 0); the payment ledger captures 302,500 and refunds 302,500, net 0; an order cancelled before delivery in neither column', async () => {
      const other = await b();
      const gone = await fullyPaid(other);
      const cancelled = followed(gone.orderId);
      await cancel(other, gone.request.id, { refundTo: 'card' }).expect(200);
      await cancelled;
      const user = await a();
      const { orderId } = await returnedA(user);
      clock.set(riyadh(day(6), '10:00'));
      const res = await refundOrder(orderId);
      expect({ status: res.status, code: codeOf(res.body) }).toEqual({
        status: 200,
        code: undefined,
      });
      await sendCardRefunds();
      await refundsAtClock(orderId);
      const sum = (rows: { amount: number }[]) =>
        rows.reduce((total, row) => total + row.amount, 0);
      expect(sum(await ledger(orderId, 'capture'))).toBe(302_500);
      expect(sum(await ledger(orderId, 'refund'))).toBe(302_500);
      expect(await vatReport()).toMatchObject({
        vatHalalas: 0,
        refundedHalalas: 0,
        refundedVatHalalas: 0,
        netVatHalalas: 0,
      });
    });

    it('OCC-86 complaint after delivery → refund: delivered on D+5 (3,000 points), a complaint resolved on D+6 with 302,500 to the card (211,750 balance + 90,750 deposit); the order stays delivered, the 3,000 taken back once, VAT 39,457 then given back 27,620 + 11,837, net 0', async () => {
      await setFlag('complaints', true);
      const user = await a();
      const { orderId, deposit, balance } = await fullyPaid(user);
      clock.set(riyadh(EVENT, '12:30'));
      const delivered = followed(orderId);
      await vendorMove(
        orderId,
        'preparing',
        'ready',
        'picked_up',
        'out_for_delivery',
        'delivered',
      );
      await delivered;
      await runPointsFeed([orderId]);
      expect(await earned(orderId)).toEqual([{ points: 3_000 }]);
      const complaint = await http()
        .post(`/v1/customer/orders/${orderId}/complaints`)
        .set(...bearer(user))
        .set('Idempotency-Key', randomUUID())
        .send({
          type: 'product_quality',
          description: 'الذبائح وصلت وفيها ريحة غير طبيعية',
        })
        .expect(201);
      clock.set(riyadh(day(6), '10:00'));
      const resolved = await http()
        .post(
          `/v1/admin/complaints/${(complaint.body as { id: string }).id}/resolve`,
        )
        .set(...bearer(await admin()))
        .send({
          refundHalalas: 302_500,
          destination: 'card',
          replyToCustomer: 'نعتذر منك، رجعنا لك المبلغ كاملا',
        });
      expect({
        status: resolved.status,
        code: codeOf(resolved.body),
      }).toEqual({ status: 200, code: undefined });
      expect(await refundRows(orderId)).toEqual([
        {
          amountHalalas: 211_750,
          destination: 'original',
          paymentId: balance.payment.id,
        },
        {
          amountHalalas: 90_750,
          destination: 'original',
          paymentId: deposit.payment.id,
        },
      ]);
      expect((await adminOrder(orderId)).status).toBe('delivered');
      await sendCardRefunds();
      await runPointsFeed([orderId]);
      await runPointsFeed([orderId]);
      expect(await reversed(orderId)).toBe(-3_000);
      expect(await earned(orderId)).toEqual([{ points: 3_000 }]);
      await refundsAtClock(orderId);
      const report = await vatReport();
      const on = (date: string) => report.rows.find((row) => row.date === date);
      expect(on(EVENT)).toMatchObject({
        vatHalalas: 39_457,
        refundedVatHalalas: 0,
      });
      expect(on(day(6))).toMatchObject({
        vatHalalas: 0,
        refundedHalalas: 302_500,
        refundedVatHalalas: 27_620 + 11_837,
      });
      expect(report).toMatchObject({
        vatHalalas: 39_457,
        refundedHalalas: 302_500,
        refundedVatHalalas: 39_457,
        netVatHalalas: 0,
      });
    });
  });

  // ==================================================== roles, flag, 1.0 compat

  describe('roles, flag, 1.0 compat', () => {
    it('OCC-60 other customer: B gets NOT_FOUND on A’s detail, accept, pay, cancel, and A’s order', async () => {
      const user = await a();
      const other = await b();
      const { request, orderId } = await depositPaid(user);
      for (const call of [
        http()
          .get(`/v1/customer/occasions/${request.id}`)
          .set(...bearer(other)),
        accept(other, request.id),
        pay(other, request.id, 'balance'),
        cancel(other, request.id),
        http()
          .get(`/v1/customer/orders/${orderId}`)
          .set(...bearer(other)),
        orderCancel(other, orderId),
      ]) {
        const res = await call;
        expect({ status: res.status, code: codeOf(res.body) }).toEqual({
          status: 404,
          code: 'NOT_FOUND',
        });
      }
      expect((await detail(user, request.id)).status).toBe('deposit_paid');
    });

    it('OCC-61 customer and staff without the area: A 403 on the admin queue and quote; S PERMISSION_DENIED on queue, quote and settings', async () => {
      const user = await a();
      const large = await created(user, exB(user));
      for (const call of [
        http()
          .get('/v1/admin/occasions')
          .set(...bearer(user)),
        http()
          .post(`/v1/admin/occasions/${large.id}/quote`)
          .set(...bearer(user))
          .send(EX_B_QUOTE),
      ])
        await call.expect(403);
      const staff = await member(['complaints']);
      for (const call of [
        http().get('/v1/admin/occasions'),
        http().post(`/v1/admin/occasions/${large.id}/quote`).send(EX_B_QUOTE),
        http().get('/v1/admin/occasions/settings'),
        http().put('/v1/admin/occasions/settings').send(occasionBody()),
      ]) {
        const res = await call.set(...bearer(staff)).expect(403);
        expect(codeOf(res.body)).toBe('PERMISSION_DENIED');
      }
    });

    it('OCC-62 vendor: V1 gets 403 on the admin occasion routes, sees its occasion order and moves it through the normal states', async () => {
      const user = await a();
      const { request, orderId } = await fullyPaid(user);
      const vendor = await v1();
      for (const call of [
        http().get('/v1/admin/occasions'),
        http().get(`/v1/admin/occasions/${request.id}`),
        http().post(`/v1/admin/occasions/${request.id}/quote`).send(EX_B_QUOTE),
      ])
        await call.set(...bearer(vendor)).expect(403);
      const seen = await http()
        .get(`/v1/vendor/orders/${orderId}`)
        .set(...bearer(vendor))
        .expect(200);
      expect((seen.body as Order).orderType).toBe('occasion');
      await vendorMove(orderId, 'preparing', 'ready');
      expect((await adminOrder(orderId)).status).toBe('ready');
    });

    it('OCC-63 other vendor: V2 gets 404 on V1’s occasion order, read and transition', async () => {
      const user = await a();
      const { orderId } = await depositPaid(user);
      const v2 = await w.vendors.approvedVendor('occ-v2');
      await http()
        .get(`/v1/vendor/orders/${orderId}`)
        .set(...bearer(v2.owner))
        .expect(404);
      await http()
        .post(`/v1/vendor/orders/${orderId}/transition`)
        .set(...bearer(v2.owner))
        .send({ to: 'preparing' })
        .expect(404);
    });

    it('OCC-64 deactivated: D with a quoted request, deactivated, gets 403 ACCOUNT_DISABLED on every occasion route', async () => {
      const d = await customer('occ-d');
      const request = await quotedA(d);
      // No HTTP route deactivates a customer's account this way: set it directly.
      await prisma.user.update({
        where: { id: d.userId },
        data: { disabledAt: clock.now() },
      });
      for (const call of [
        http()
          .get('/v1/customer/occasions')
          .set(...bearer(d)),
        http()
          .get(`/v1/customer/occasions/${request.id}`)
          .set(...bearer(d)),
        accept(d, request.id),
        estimate(d, exA(d)),
        submit(d, exA(d)),
        cancel(d, request.id),
      ]) {
        const res = await call;
        expect({ status: res.status, code: codeOf(res.body) }).toEqual({
          status: 403,
          code: 'ACCOUNT_DISABLED',
        });
      }
    });

    it('OCC-65 flag off, customer: FEATURE_DISABLED (occasions) on every customer route', async () => {
      const user = await a();
      const request = await acceptedA(user);
      await setFlag('occasions', false);
      const id = request.id;
      for (const call of [
        http().get('/v1/public/occasions/types'),
        http()
          .get('/v1/customer/occasions/products')
          .set(...bearer(user)),
        http()
          .get('/v1/customer/occasions/availability')
          .query({ fulfilment: 'pickup' })
          .set(...bearer(user)),
        estimate(user, exA(user)),
        submit(user, exA(user)),
        http()
          .get('/v1/customer/occasions')
          .set(...bearer(user)),
        http()
          .get(`/v1/customer/occasions/${id}`)
          .set(...bearer(user)),
        accept(user, id),
        requestChange(user, id),
        pay(user, id, 'deposit'),
        balanceCod(user, id),
        cancel(user, id),
      ]) {
        const res = await call;
        expect({ status: res.status, body: res.body as object }).toEqual({
          status: 404,
          body: expect.objectContaining({
            code: 'FEATURE_DISABLED',
            details: { feature: 'occasions' },
          }) as object,
        });
      }
    });

    it('OCC-66 flag off, admin + settings: admin routes FEATURE_DISABLED, settings 200, features.occasions false, the products still in the catalog', async () => {
      const user = await a();
      const large = await created(user, exB(user));
      await setFlag('occasions', false);
      const owner = await admin();
      for (const call of [
        http().get('/v1/admin/occasions'),
        http().get('/v1/admin/occasions/counts'),
        http().get(`/v1/admin/occasions/${large.id}`),
        http().post(`/v1/admin/occasions/${large.id}/quote`).send(EX_B_QUOTE),
        http()
          .post(`/v1/admin/occasions/${large.id}/reject`)
          .send({ reason: 'لا' }),
      ]) {
        const res = await call.set(...bearer(owner));
        expect({ status: res.status, code: codeOf(res.body) }).toEqual({
          status: 404,
          code: 'FEATURE_DISABLED',
        });
      }
      await http()
        .get('/v1/admin/occasions/settings')
        .set(...bearer(owner))
        .expect(200);
      await http()
        .put('/v1/admin/occasions/settings')
        .set(...bearer(owner))
        .send(occasionBody())
        .expect(200);
      const client = await http().get('/v1/public/settings/client').expect(200);
      expect(client.body).toMatchObject({ features: { occasions: false } });
      for (const id of [productA, productB, productC])
        await http().get(`/v1/public/products/${id}`).expect(200);
    });

    it('OCC-67 flag off, live order: the order readable, cancelled through the orders routes (302,500 refunded), the jobs still run', async () => {
      const user = await a();
      const { request, orderId } = await fullyPaid(user);
      const other = await b();
      const owed = await depositPaid(other);
      await setFlag('occasions', false);
      await customerOrder(user, orderId);
      clock.set(riyadh(day(2), '09:00'));
      await expireQuotes();
      await remindersJob();
      expect(await notices(request.id, 'occasion_reminder_d3')).toBe(1);
      expect(await notices(owed.request.id, 'occasion_reminder_d3')).toBe(1);
      clock.set(riyadh(day(3), '00:00'));
      await balanceDueJob();
      expect(await notices(owed.request.id, 'occasion_balance_due')).toBe(1);
      await orderCancel(user, orderId).expect(200);
      expect(
        (await orderRefunds(orderId)).reduce(
          (sum, r) => sum + r.amountHalalas,
          0,
        ),
      ).toBe(302_500);
      await adminCancel(owed.orderId);
      expect(
        (await orderRefunds(owed.orderId)).reduce(
          (sum, r) => sum + r.amountHalalas,
          0,
        ),
      ).toBe(90_750);
    });

    it('OCC-68 1.0 compat, order parse: list and detail answer an existing OrderStatus, orderType occasion, the Ex A totals, and only the additive fields new', async () => {
      const user = await a();
      const { orderId } = await fullyPaid(user);
      const list = (
        await http()
          .get('/v1/customer/orders')
          .set(...bearer(user))
          .expect(200)
      ).body as { items: { id: string; status: string; orderType: string }[] };
      const row = list.items.find((item) => item.id === orderId);
      expect(row).toMatchObject({ orderType: 'occasion' });
      expect(ORDER_STATUSES_1_0).toContain(row?.status);
      const order = await customerOrder(user, orderId);
      expect(ORDER_STATUSES_1_0).toContain(order.status);
      expect(order).toMatchObject({
        orderType: 'occasion',
        totalHalalas: 302_500,
        vatHalalas: 39_457,
      });
      const extra = Object.keys(order).filter(
        (key) => !ORDER_KEYS_1_0.includes(key),
      );
      expect(extra.sort()).toEqual(ORDER_ADDITIVE);
    });

    it('OCC-69 1.0 compat, flags off: features occasions/kitchens/adha false; an ordinary order shows the additive fields 0/null only', async () => {
      for (const flag of ['occasions', 'kitchens', 'adha'])
        await setFlag(flag, false);
      const client = await http().get('/v1/public/settings/client').expect(200);
      expect(client.body).toMatchObject({
        features: { occasions: false, kitchens: false, adha: false },
      });
      const checkout = new CheckoutSteps(w.vendors, suiteCatalog);
      const user = await a();
      await http()
        .post('/v1/customer/cart/items')
        .set(...bearer(user))
        .send({
          productId: productA,
          sizeId: sizeA,
          cuttingStyleId: fridgeCut,
          packaging: 'vacuum',
          exclusionItemIds: [],
          quantity: 1,
        })
        .expect(200);
      await checkout.chooseFulfilment(user, 'pickup');
      const placed = await checkout.place(user).expect(201);
      const orderId = (placed.body as { order: { id: string } }).order.id;
      const order = await customerOrder(user, orderId);
      expect(order).toMatchObject({
        adha: null,
        cookingJob: null,
        occasionRequestId: null,
        serviceFeeHalalas: 0,
        cashToCollectHalalas: order.totalHalalas,
        source: 'cart',
        reservedAnimalId: null,
        depositHalalas: 0,
        visitFeeCreditHalalas: 0,
      });
      const extra = Object.keys(order).filter(
        (key) => !ORDER_KEYS_1_0.includes(key),
      );
      expect(extra.sort()).toEqual(ORDER_ADDITIVE);
    });

    it('OCC-70 action = GET: each POST answers the body of the next GET, customer and admin', async () => {
      const user = await a();
      const request = await quotedA(user);
      expect(request).toEqual(await detail(user, request.id));
      const accepted = (await accept(user, request.id).expect(200))
        .body as Detail;
      expect(accepted).toEqual(await detail(user, request.id));
      const deposit = await paid(user, request.id, 'deposit');
      expect(deposit.occasion).toEqual(await detail(user, request.id));
      await capture(deposit.payment.id);
      const cod = (await balanceCod(user, request.id).expect(200))
        .body as Detail;
      expect(cod).toEqual(await detail(user, request.id));
      const cancelled = (
        await cancel(user, request.id, { refundTo: 'card' }).expect(200)
      ).body as Detail;
      expect(cancelled).toEqual(await detail(user, request.id));
      const change = await quotedA(user);
      const changed = (await requestChange(user, change.id).expect(200))
        .body as Detail;
      expect(changed).toEqual(await detail(user, change.id));
      const large = await created(user, exB(user));
      const quoted = (await quote(large.id)).body as Detail;
      expect(quoted).toEqual(await adminDetail(large.id));
      const refused = await created(user, exB(user));
      const rejected = (await reject(refused.id)).body as Detail;
      expect(rejected).toEqual(await adminDetail(refused.id));
    });
  });

  // ======================================= the API side of the staging UI checks

  describe('UI checks (API side)', () => {
    it('OCC-80 dashboard queue: needs_quote first; Ex B shows the estimate 1,106,500', async () => {
      const user = await a();
      await quotedA(user);
      const large = await created(user, exB(user));
      const items = (
        (
          await http()
            .get('/v1/admin/occasions')
            .query({ limit: 50 })
            .set(...bearer(await admin()))
            .expect(200)
        ).body as { items: Summary[] }
      ).items;
      expect(items[0]?.status).toBe('needs_quote');
      expect(items.find((item) => item.id === large.id)?.totalHalalas).toBe(
        1_106_500,
      );
    });

    it('OCC-81 dashboard quote: the API sends 998,567, VAT 130,248, deposit 299,570, balance 698,997', async () => {
      const large = await quotedB();
      expect(await adminDetail(large.id)).toMatchObject({
        status: 'quoted',
        totalHalalas: 998_567,
        vatHalalas: 130_248,
        depositHalalas: 299_570,
        balanceHalalas: 698_997,
      });
    });

    it('OCC-82 dashboard payment status: deposit paid then both paid, both refunded after OCC-25; the order linked', async () => {
      const user = await a();
      const { request, orderId } = await depositPaid(user);
      const statuses = async () =>
        (await adminDetail(request.id)).payments.map((p) => [p.part, p.status]);
      expect(await statuses()).toEqual([
        ['deposit', 'paid'],
        ['balance', 'due'],
      ]);
      const balance = await paidLater(user, request.id, 'balance');
      await capture(balance.payment.id);
      expect(await statuses()).toEqual([
        ['deposit', 'paid'],
        ['balance', 'paid'],
      ]);
      await cancel(user, request.id, { refundTo: 'card' }).expect(200);
      expect(await statuses()).toEqual([
        ['deposit', 'refunded'],
        ['balance', 'refunded'],
      ]);
      expect((await adminDetail(request.id)).orderId).toBe(orderId);
    });

    it('OCC-83 mobile wizard: at D0 16:01 the earliest date is D+3; D+2 is not offered', async () => {
      clock.set(riyadh(D0, '16:01'));
      const user = await a();
      const body = (
        await http()
          .get('/v1/customer/occasions/availability')
          .query({ fulfilment: 'delivery', addressId: user.addressId })
          .set(...bearer(user))
          .expect(200)
      ).body as Availability;
      expect(body.earliestDate).toBe(day(3));
      expect(body.days.map((d) => d.date)).not.toContain(day(2));
    });

    it('OCC-84 mobile full flow: Ex B submit → quote → accept → 299,570 + 698,997 = 998,567, statuses as OCC-12 to OCC-14', async () => {
      const user = await a();
      const large = await created(user, exB(user));
      expect(large.status).toBe('needs_quote');
      await quote(large.id);
      expect((await detail(user, large.id)).status).toBe('quoted');
      await accept(user, large.id).expect(200);
      const deposit = await paid(user, large.id, 'deposit');
      await capture(deposit.payment.id);
      expect((await detail(user, large.id)).status).toBe('deposit_paid');
      const balance = await paidLater(user, large.id, 'balance');
      await capture(balance.payment.id);
      expect(
        deposit.payment.amountHalalas + balance.payment.amountHalalas,
      ).toBe(998_567);
      expect(await detail(user, large.id)).toMatchObject({
        status: 'scheduled',
        paidHalalas: 998_567,
      });
    });

    it('OCC-85 clients, flag off: features.occasions false and the counts behind FEATURE_DISABLED, so no entry point, count or badge', async () => {
      await setFlag('occasions', false);
      const client = await http().get('/v1/public/settings/client').expect(200);
      expect(client.body).toMatchObject({ features: { occasions: false } });
      const counts = await http()
        .get('/v1/admin/occasions/counts')
        .set(...bearer(await admin()))
        .expect(404);
      expect(codeOf(counts.body)).toBe('FEATURE_DISABLED');
    });
  });
});
