import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type request from 'supertest';
import type { App } from 'supertest/types';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { CLOCK } from '@common/time/clock.port';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { OutboxStore } from '@infra/database/outbox-store';
import { PrismaService } from '@infra/database/prisma.service';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  FAKE_PAYMENT_SESSIONS,
  FakePaymentProvider,
} from '@integrations/payments/testing';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { InvalidatePublicCatalogUseCase } from '@modules/catalog';
import { AccrueOrderSaleUseCase } from '@modules/finance/application/accrue-order-sale.use-case';
import { AccrueVisitEarningUseCase } from '@modules/finance/application/accrue-visit-earning.use-case';
import { ProcessFinanceFeedUseCase } from '@modules/finance/application/process-finance-feed.use-case';
import { ReverseOrderRefundUseCase } from '@modules/finance/application/reverse-order-refund.use-case';
import { OutboxFinanceFeed } from '@modules/finance/infrastructure/outbox-finance-feed';
import { ApplyOrderPointsUseCase } from '@modules/loyalty/application/apply-order-points.use-case';
import { ProcessOrderPointsFeedUseCase } from '@modules/loyalty/application/process-order-points-feed.use-case';
import { OutboxOrderPointsFeed } from '@modules/loyalty/infrastructure/outbox-order-points-feed';
import { SendCardRefundsUseCase } from '@modules/refunds/application/send-card-refunds.use-case';
import { CatalogJourney } from '../support/catalog-journey';
import { createHttpApp } from '../support/create-http-app';
import { VendorJourney, type TestUser } from '../support/vendor-journey';
import { CreatePlatformVendorUseCase } from '@modules/vendors';

type Name = { ar: string; en: string };
type SeasonSlot = { id: string; start: string; end: string; capacity: number };
type SeasonBody = {
  id: string;
  isActive: boolean;
  phase: string;
  days: { date: string; slots: SeasonSlot[] }[];
};
type SlotLeft = {
  id: string;
  start: string;
  end: string;
  capacity: number;
  remaining: number;
  isAvailable: boolean;
};
type VendorDays = {
  vendorId: string;
  phase: string;
  days: { date: string; isAvailable: boolean; slots: SlotLeft[] }[];
};
type CheckoutDay = {
  date: string;
  isAvailable: boolean;
  reason: string | null;
  window: { start: string; end: string } | null;
  label: Name | null;
  hijriDay: number | null;
  slots: SlotLeft[] | null;
};
type CartBody = {
  orderType: string | null;
  lines: { id: string; productId: string; isAvailable: boolean }[];
  fulfilment: { slot: { id: string } | null } | null;
  subtotalHalalas: number;
  deliveryFeeHalalas: number;
  totalHalalas: number;
  vatHalalas: number;
  issues: { code: string; lineId: string }[];
  canCheckout: boolean;
};
type OrderBody = {
  id: string;
  number: string;
  status: string;
  orderType: string;
  subtotalHalalas: number;
  pointsDiscountHalalas: number;
  deliveryFeeHalalas: number;
  totalHalalas: number;
  vatHalalas: number;
  canCancel: boolean;
  fulfilmentDate: string;
  window: { start: string; end: string } | null;
  adha: { slotId: string; cancelUntil: string } | null;
  items: { cutting: { name: Name } | null }[];
  refunds: { amountHalalas: number; destination: string; status: string }[];
  refundableHalalas: number;
  history: { from: string | null; to: string; actorType: string }[];
  timeline: { kind: string; amountHalalas: number | null }[];
};
type PlacedBody = {
  order: OrderBody;
  payment: { id: string; amountHalalas: number } | null;
};
type PaymentMethods = {
  items: { method: string; isAvailable: boolean; reason: string | null }[];
  walletBalanceHalalas: number;
  totalHalalas: number;
};
type BoardSlot = {
  id: string;
  booked: number;
  capacity: number;
  percent: number;
  status: string;
  byMeatType: { meatTypeId: string | null; name: Name; count: number }[];
};
type BoardBody = {
  vendorCount: number;
  days: { date: string; slots: BoardSlot[] }[];
};
/** One vendor of a case: its Adha product (165 000, the three cuts) and the product's size. */
type AdhaVendor = {
  vendorId: string;
  owner: TestUser;
  productId: string;
  sizeId: string;
};
/** What one case creates; afterEach deletes it, so every case starts from the baseline. */
type World = {
  vendors: VendorJourney;
  catalog: CatalogJourney;
  vendorIds: string[];
  customerIds: string[];
  dishIds: string[];
  kitchenIds: string[];
  sacrificeIds: string[];
  memo: Map<string, Promise<unknown>>;
};

/** A square no other suite draws a zone at. */
const ZONE = {
  type: 'Polygon',
  coordinates: [
    [
      [57.0, 21.0],
      [57.2, 21.0],
      [57.2, 21.2],
      [57.0, 21.2],
      [57.0, 21.0],
    ],
  ],
};
const INSIDE = { latitude: 21.1, longitude: 57.1 };

/** The plan's default clock: Riyadh 2027-05-10 09:00, phase direct. */
const DEFAULT = new Date('2027-05-10T06:00:00.000Z');
const E1 = '2027-05-16';
const E2 = '2027-05-17';
const E3 = '2027-05-18';
const E4 = '2027-05-19';
/** E1-AM (07:00 Riyadh, 04:00Z) less 48 hours. */
const E1_AM_CANCEL_UNTIL = '2027-05-14T04:00:00.000Z';
const PAYMENT_WINDOW_MS = 15 * 60_000;

const PRICE = 165_000;
const FRIDGE_EXTRA = 1_500;
const REGULAR_PRICE = 10_000;
const DELIVERY_FEE = 2_500;
const COMMISSION_BP = 1_000;

/** The flags of the baseline; every other flag stays as the suite found it. */
const BASELINE_FLAGS = {
  adha: true,
  wallet: true,
  loyalty: true,
  cancellation: true,
} as const;
/** The cut-offs of the scheduling plan, `adha` 20:00 + 3. */
const BASELINE_CUTOFFS = {
  readyMeat: { time: '12:00', leadDays: 0 },
  carcass: { time: '10:00', leadDays: 1 },
  cooked: { time: '14:00', leadDays: 0 },
  occasion: { time: '16:00', leadDays: 2 },
  adha: { time: '20:00', leadDays: 3 },
};
/** The seed's COD order types: no `adha`. */
const SEED_COD_TYPES = ['ready_meat', 'carcass', 'cooked', 'occasion', 'mixed'];

/**
 * ADH-66: the 1.0 keys of a checkout day, a cart fulfilment and an order (the DTOs
 * before #131), and the keys #131 added, which must answer null for a regular cart.
 */
const DAY_KEYS_1_0 = ['date', 'isAvailable', 'reason', 'window'];
const DAY_ADDITIVE = ['hijriDay', 'label', 'slots'];
const FULFILMENT_KEYS_1_0 = [
  'addressId',
  'date',
  'method',
  'pickupPoint',
  'window',
];
const FULFILMENT_ADDITIVE = ['slot'];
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
/** `adha` (#131), `cookingJob` (#127), the occasion money fields (#122) and the reserved-animal fields (#167): null or 0 (`source` `cart`) for an order with no occasion or animal, cash the order's own amount. */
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

const SEASON_TABLES = [
  'adha_seasons',
  'adha_days',
  'adha_slots',
  'adha_slot_bookings',
] as const;

/**
 * The Adha journeys of the special-services test plan (#136 SVC-QA-1,
 * docs/qa/special-services-test-plan.md, rows ADH-01 to ADH-68; contract
 * docs/contracts/v11-part3/adha.md). Black-box through HTTP on a fixed clock (`CLOCK`),
 * the plan's Baseline written before every case: the flags, cut-offs, COD rules,
 * delivery fee and capacity defaults on the shared settings row, the season E1 to E4
 * with every slot capacity 2 per vendor, and fresh vendors V1 and V2 (commission
 * 1 000 bp) and customers per case, all deleted after it. The headline journey "Adha
 * booking at capacity" is ADH-20 to ADH-29; a row that builds on another replays that
 * row's setup in its own case. Writes the settings row and the season singleton, both
 * put back after the suite: serial settings phase.
 */
describe('Adha journeys (e2e)', () => {
  const clock = new FixedClock(DEFAULT);
  const fake = new FakePaymentProvider();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let sms: FakeSmsProvider;
  let storage: FakeStorageProvider;
  let suite: VendorJourney;
  let suiteCatalog: CatalogJourney;
  let admin: TestUser;
  /** Staff with only the orders area (O) and only the settings area (S). */
  let adminO: TestUser;
  let adminS: TestUser;
  let categoryId: string;
  let meatType: { id: string; name: Name };
  let quarters: string;
  let fridge: string;
  let minced: string;
  let zoneId: string;
  let season: SeasonBody;
  let savedSettings: Prisma.OperationsSettingsUpdateInput;
  let savedFeatures: Record<string, unknown> = {};
  const savedSeason: Record<string, unknown[]> = {};
  const roleIds: string[] = [];
  /** The users of every staff member the suite added (adminO, adminS, ADH-61's); their audit rows go too. */
  const staffUserIds: string[] = [];
  const tag = randomUUID().slice(0, 8);
  let w: World;

  const removeSeason = () =>
    prisma.$transaction(
      [...SEASON_TABLES]
        .reverse()
        .map((table) => prisma.$executeRawUnsafe(`DELETE FROM "${table}"`)),
    );

  const setFlag = (flag: string, on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object(${flag}::text, ${on}::boolean)
    WHERE "singleton"`;

  beforeAll(async () => {
    sms = new FakeSmsProvider();
    storage = new FakeStorageProvider();
    const config: PaymentsConfig = {
      activeProvider: 'fake',
      deploymentEnv: 'development',
      publicBaseUrl: 'http://localhost',
    };
    app = await createHttpApp({
      overrides: [
        { provide: CLOCK, useValue: clock },
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        { provide: FAKE_PAYMENT_SESSIONS, useValue: fake },
        { provide: paymentsConfig.KEY, useValue: config },
      ],
    });
    prisma = app.get(PrismaService);
    // P-ADH-J (ADH-16) is JAZLA's own product: the platform vendor must exist (idempotent).
    await app.get(CreatePlatformVendorUseCase, { strict: false }).execute();
    await app.listen(0, '127.0.0.1');
    config.publicBaseUrl = await app.getUrl();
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
      defaultOrdersPerDay: row.defaultOrdersPerDay,
      defaultCarcassesPerDay: row.defaultCarcassesPerDay,
      closedDays: row.closedDays as Prisma.InputJsonValue,
      isPaused: row.isPaused,
    };
    for (const table of SEASON_TABLES)
      savedSeason[table] = (
        await prisma.$queryRawUnsafe<{ row: unknown }[]>(
          `SELECT to_jsonb(t) AS row FROM "${table}" t`,
        )
      ).map(({ row: saved }) => saved);
    await removeSeason();
    await writeSettings();

    admin = await suite.admin();
    adminO = await member(['orders']);
    adminS = await member(['settings']);
    categoryId = await suiteCatalog.listItem(admin, 'categories');
    meatType = {
      id: await named('meat-types', 'نعيمي', 'Naeemi'),
      name: { ar: `نعيمي ${tag}`, en: `Naeemi ${tag}` },
    };
    quarters = await named('cutting-styles', 'أرباع', 'Quarters');
    fridge = await named('cutting-styles', 'تفصيل ثلاجة', 'Fridge cut');
    minced = await named('cutting-styles', 'مفروم', 'Minced');
    const zone = await suiteCatalog.http
      .post('/v1/admin/coverage-zones')
      .set(...bearer(admin))
      .send({
        name: { ar: 'منطقة رحلة الأضاحي', en: 'Adha journey zone' },
        city: 'الرياض',
        polygon: ZONE,
      })
      .expect(201);
    zoneId = (zone.body as { id: string }).id;
  });

  beforeEach(async () => {
    clock.set(DEFAULT);
    await writeSettings();
    await writeSeason();
    w = {
      vendors: new VendorJourney(app, sms, storage),
      catalog: undefined as unknown as CatalogJourney,
      vendorIds: [],
      customerIds: [],
      dishIds: [],
      kitchenIds: [],
      sacrificeIds: [],
      memo: new Map(),
    };
    w.catalog = new CatalogJourney(app, w.vendors);
    await invalidate();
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
        await removeSeason();
        for (const table of SEASON_TABLES)
          for (const saved of savedSeason[table] ?? [])
            await prisma.$executeRawUnsafe(
              `INSERT INTO "${table}" SELECT * FROM jsonb_populate_record(NULL::"${table}", $1::jsonb)`,
              JSON.stringify(saved),
            );
      });
      await step(() =>
        prisma.auditLog.deleteMany({
          where: {
            actorId: {
              in: [admin?.userId, ...staffUserIds].filter(
                (id) => id !== undefined,
              ),
            },
          },
        }),
      );
      // `in`, never a bare id: an unset zoneId would match every row.
      const zones = zoneId === undefined ? [] : [zoneId];
      await step(() =>
        prisma.auditLog.deleteMany({ where: { entityId: { in: zones } } }),
      );
      // ADH-16's kitchen serves the zone (restricts its delete).
      await step(() =>
        prisma.kitchenZone.deleteMany({ where: { zoneId: { in: zones } } }),
      );
      await step(() =>
        prisma.coverageZone.deleteMany({ where: { id: { in: zones } } }),
      );
      await step(() =>
        prisma.staffMember.deleteMany({
          where: { userId: { in: staffUserIds } },
        }),
      );
      await step(() =>
        prisma.staffRole.deleteMany({ where: { id: { in: roleIds } } }),
      );
      await step(() => suiteCatalog.cleanUp());
      await step(() => suite.cleanUp());
    } finally {
      await app.close();
    }
    if (failure !== undefined) throw failure;
  });

  // ---------------------------------------------------------------- baseline

  /** The plan's Baseline settings on the shared row; flags not named keep the suite's start. */
  function writeSettings() {
    return prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        features: { ...savedFeatures, ...BASELINE_FLAGS },
        cutoffs: BASELINE_CUTOFFS,
        codEnabled: true,
        codMaxOrderHalalas: null,
        codAllowedOrderTypes: SEED_COD_TYPES,
        codConfirmation: 'review',
        minOrderHalalas: 0,
        deliveryFeeHalalas: DELIVERY_FEE,
        bookingHorizonDays: 14,
        defaultOrdersPerDay: 40,
        defaultCarcassesPerDay: 10,
        closedDays: [],
        isPaused: false,
      },
    });
  }

  const day = (
    date: string,
    methods: string,
    cookingAllowed: boolean,
    allowedCutIds: string[],
    slots: { start: string; end: string; capacity: number }[],
  ) => ({ date, methods, cookingAllowed, allowedCutIds, slots });

  /** The plan's season: E1 to E4, every slot 2 carcasses per vendor. */
  const seasonBody = (days?: unknown[]) => ({
    hijriYear: 1448,
    bookingOpensAt: '2027-05-02T21:00:00.000Z',
    earlyBookingEndsAt: '2027-05-06T20:59:59.000Z',
    lastBookingDate: '2027-05-13',
    eidDate: E1,
    cancelUntilHoursBefore: 48,
    days: days ?? [
      day(
        E1,
        'both',
        false,
        [quarters, fridge],
        [
          { start: '07:00', end: '11:00', capacity: 2 },
          { start: '13:00', end: '17:00', capacity: 2 },
        ],
      ),
      day(
        E2,
        'delivery',
        true,
        [quarters, minced],
        [{ start: '08:00', end: '14:00', capacity: 2 }],
      ),
      day(
        E3,
        'both',
        false,
        [quarters],
        [{ start: '08:00', end: '14:00', capacity: 2 }],
      ),
      day(
        E4,
        'both',
        false,
        [quarters],
        [{ start: '08:00', end: '14:00', capacity: 2 }],
      ),
    ],
  });

  const putSeason = (body: object, user: TestUser = admin) =>
    w.catalog.http
      .put('/v1/admin/adha-season')
      .set(...bearer(user))
      .send(body);
  const getSeason = (user: TestUser = admin) =>
    suiteCatalog.http.get('/v1/admin/adha-season').set(...bearer(user));
  const seasonAction = (name: 'activate' | 'deactivate') =>
    suiteCatalog.http
      .post(`/v1/admin/adha-season/${name}`)
      .set(...bearer(admin));
  const publicSeason = () => suiteCatalog.http.get('/v1/public/adha-season');

  async function writeSeason() {
    season = (
      await suiteCatalog.http
        .put('/v1/admin/adha-season')
        .set(...bearer(admin))
        .send(seasonBody())
        .expect(200)
    ).body as SeasonBody;
    season = (await seasonAction('activate').expect(200)).body as SeasonBody;
  }

  // ----------------------------------------------------------------- cleanup

  async function cleanWorld(world: World) {
    const { vendorIds, customerIds } = world;
    // A case's admin may have saved the season; the suite's admin owns it again.
    await prisma.adhaSeason.updateMany({ data: { updatedById: admin.userId } });
    const orders = await prisma.order.findMany({
      where: {
        OR: [{ vendorId: { in: vendorIds } }, { userId: { in: customerIds } }],
      },
      select: { id: true },
    });
    const orderIds = orders.map(({ id }) => id);
    const contributions = await prisma.charityContribution.findMany({
      where: { userId: { in: customerIds } },
      select: { id: true },
    });
    const payment = {
      OR: [
        { orderId: { in: orderIds } },
        {
          charityContributionId: {
            in: contributions.map(({ id }) => id),
          },
        },
      ],
    };
    // The ledgers are insert-only in the application; a test removes its own rows.
    await prisma.refund.deleteMany({ where: { payment } });
    await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
    await prisma.orderRefund.deleteMany({
      where: { orderId: { in: orderIds } },
    });
    await prisma.paymentEvent.deleteMany({ where: { payment } });
    await prisma.payment.deleteMany({ where: payment });
    await prisma.charityContribution.deleteMany({
      where: { userId: { in: customerIds } },
    });
    await prisma.charitySacrifice.deleteMany({
      where: { id: { in: world.sacrificeIds } },
    });
    await prisma.walletTransaction.deleteMany({
      where: { wallet: { userId: { in: customerIds } } },
    });
    await prisma.wallet.deleteMany({ where: { userId: { in: customerIds } } });
    await prisma.pointsTransaction.deleteMany({
      where: { userId: { in: customerIds } },
    });
    await prisma.pointsAccount.deleteMany({
      where: { userId: { in: customerIds } },
    });
    const accounts = await prisma.vendorAccount.findMany({
      where: { vendorId: { in: vendorIds } },
      select: { id: true },
    });
    const accountIds = accounts.map(({ id }) => id);
    await prisma.vendorLedgerEntry.deleteMany({
      where: { accountId: { in: accountIds } },
    });
    await prisma.vendorAccount.deleteMany({
      where: { id: { in: accountIds } },
    });
    const shipments = await prisma.shipment.findMany({
      where: { vendorId: { in: vendorIds } },
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: {
        entityId: {
          in: [...orderIds, ...shipments.map(({ id }) => id), ...customerIds],
        },
      },
    });
    await prisma.shipment.deleteMany({
      where: { vendorId: { in: vendorIds } },
    });
    await prisma.$executeRaw`
      DELETE FROM "outbox_events"
      WHERE "payload"->>'orderId' = ANY(${orderIds}::text[])
        OR "payload"->>'userId' = ANY(${customerIds}::text[])`;
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
    await prisma.adhaSlotBooking.deleteMany({
      where: { vendorId: { in: vendorIds } },
    });
    await prisma.dayCapacity.deleteMany({
      where: { vendorId: { in: vendorIds } },
    });
    await world.catalog.cleanUp();
    await world.vendors.cleanUp();
    await prisma.kitchen.deleteMany({
      where: { id: { in: world.kitchenIds } },
    });
    await prisma.dish.deleteMany({ where: { id: { in: world.dishIds } } });
  }

  // ----------------------------------------------------------------- helpers

  function bearer(user: TestUser): [string, string] {
    return ['Authorization', `Bearer ${user.accessToken}`];
  }
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;
  const invalidate = () => app.get(InvalidatePublicCatalogUseCase).execute();

  /** An admin list entry with this name (and the suite's tag, names are unique). */
  async function named(
    path: 'meat-types' | 'cutting-styles',
    ar: string,
    en: string,
  ): Promise<string> {
    const res = await suiteCatalog.http
      .post(`/v1/admin/lists/${path}`)
      .set(...bearer(admin))
      .send({ name: { ar: `${ar} ${tag}`, en: `${en} ${tag}` } })
      .expect(201);
    const id = (res.body as { id: string }).id;
    suiteCatalog.rememberListItem(path, id);
    return id;
  }

  /**
   * A staff member with these areas, signed in as an admin, through the staff routes
   * (behind `staffRoles`, on for the call and then back as the suite found it:
   * only called with the baseline written).
   */
  async function member(permissions: string[]): Promise<TestUser> {
    await setFlag('staffRoles', true);
    const phone = suite.phone('adha-journey-staff');
    try {
      const n = roleIds.length + 1;
      const role = await suiteCatalog.http
        .post('/v1/admin/roles')
        .set(...bearer(admin))
        .send({
          name: { ar: `دور ${tag} ${n}`, en: `Role ${tag} ${n}` },
          permissions,
        })
        .expect(201);
      roleIds.push((role.body as { id: string }).id);
      const staff = await suiteCatalog.http
        .post('/v1/admin/staff')
        .set(...bearer(admin))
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

  function once<T>(key: string, make: () => Promise<T>): Promise<T> {
    if (!w.memo.has(key)) w.memo.set(key, make());
    return w.memo.get(key) as Promise<T>;
  }

  const adhaBody = () => ({
    orderType: 'adha',
    name: { ar: 'خروف نعيمي', en: 'Naeemi sheep' },
    description: { ar: 'أضحية', en: 'Sacrifice' },
    categoryId,
    meatTypeId: meatType.id,
    sizes: [
      {
        approxWeightGrams: 20_000,
        priceHalalas: PRICE,
        tag: { ar: 'كبير', en: 'Large' },
      },
    ],
    cuttings: [
      { cuttingStyleId: quarters, extraPriceHalalas: 0 },
      { cuttingStyleId: fridge, extraPriceHalalas: FRIDGE_EXTRA },
      { cuttingStyleId: minced, extraPriceHalalas: 0 },
    ],
    packagings: [],
    exclusionItemIds: [],
    fulfilment: 'both',
  });

  async function sizeOf(productId: string): Promise<string> {
    const res = await w.catalog.http
      .get(`/v1/public/products/${productId}`)
      .expect(200);
    return (res.body as { sizes: { id: string }[] }).sizes[0]?.id ?? '';
  }

  /** A vendor with commission 1 000 bp and its published Adha product (P-ADH-1 or P-ADH-2). */
  async function adhaVendor(label: string): Promise<AdhaVendor> {
    const vendor = await w.vendors.approvedVendor(label);
    w.vendorIds.push(vendor.vendorId);
    await w.catalog.http
      .put(`/v1/admin/vendors/${vendor.vendorId}/commission`)
      .set(...bearer(admin))
      .send({ commissionBasisPoints: COMMISSION_BP })
      .expect(200);
    const image = await w.catalog.image(vendor.owner, 'vendor');
    const draft = await w.catalog.http
      .post('/v1/vendor/products')
      .set(...bearer(vendor.owner))
      .send({ ...adhaBody(), imageMediaIds: [image] })
      .expect(201);
    const productId = (draft.body as { id: string }).id;
    w.catalog.rememberProduct(productId);
    const submitted = await w.catalog.http
      .post(`/v1/vendor/products/${productId}/submit`)
      .set(...bearer(vendor.owner))
      .expect(200);
    await w.catalog.http
      .post(`/v1/admin/products/${productId}/approve`)
      .set(...bearer(admin))
      .send({
        submittedAt: (submitted.body as { submittedAt: string }).submittedAt,
      })
      .expect(200);
    return {
      vendorId: vendor.vendorId,
      owner: vendor.owner,
      productId,
      sizeId: await sizeOf(productId),
    };
  }

  const v1 = () => once('v1', () => adhaVendor('adh-v1'));
  const v2 = () => once('v2', () => adhaVendor('adh-v2'));

  /** P-REG: V1's ready meat at 10 000, no extras. */
  const pReg = () =>
    once('p-reg', async () => {
      const vendor = await v1();
      return regularOf(vendor.owner);
    });
  /** A regular product of another vendor (V2). */
  const pRegV2 = () =>
    once('p-reg-v2', async () => regularOf((await v2()).owner));

  async function regularOf(owner: TestUser): Promise<string> {
    const image = await w.catalog.image(owner, 'vendor');
    const res = await w.catalog.http
      .post('/v1/vendor/products')
      .set(...bearer(owner))
      .send({
        name: { ar: 'لحم طازج', en: 'Fresh meat' },
        description: { ar: 'طازج يوميًا', en: 'Fresh daily' },
        categoryId,
        meatTypeId: meatType.id,
        imageMediaIds: [image],
        sizes: [{ approxWeightGrams: 1_000, priceHalalas: REGULAR_PRICE }],
        cuttings: [{ cuttingStyleId: quarters, extraPriceHalalas: 0 }],
        packagings: [],
        exclusionItemIds: [],
        fulfilment: 'both',
      })
      .expect(201);
    const id = (res.body as { id: string }).id;
    w.catalog.rememberProduct(id);
    const submitted = await w.catalog.http
      .post(`/v1/vendor/products/${id}/submit`)
      .set(...bearer(owner))
      .expect(200);
    await w.catalog.http
      .post(`/v1/admin/products/${id}/approve`)
      .set(...bearer(admin))
      .send({
        submittedAt: (submitted.body as { submittedAt: string }).submittedAt,
      })
      .expect(200);
    return id;
  }

  /** A signed-in customer with a full name. */
  async function customer(label: string): Promise<TestUser> {
    const user = await w.vendors.customer(label);
    w.customerIds.push(user.userId);
    await w.catalog.http
      .patch('/v1/customer/profile')
      .set(...bearer(user))
      .send({ fullName: 'عبدالله الحربي' })
      .expect(200);
    return user;
  }

  /** C1: wallet 400 000, points 20 000. */
  const c1 = () =>
    once('c1', async () => {
      const user = await customer('adh-c1');
      await credit(user, 400_000);
      await givePoints(user, 20_000);
      return user;
    });
  const c2 = () => once('c2', () => customer('adh-c2'));

  async function credit(user: TestUser, amountHalalas: number) {
    await w.catalog.http
      .post(`/v1/admin/customers/${user.userId}/wallet/adjustments`)
      .set(...bearer(admin))
      .set('Idempotency-Key', randomUUID())
      .send({ type: 'credit', amountHalalas, reason: 'رصيد تجربة' })
      .expect(201);
  }

  async function givePoints(user: TestUser, points: number) {
    await w.catalog.http
      .post(`/v1/admin/customers/${user.userId}/points/adjustments`)
      .set(...bearer(admin))
      .set('Idempotency-Key', randomUUID())
      .send({ type: 'credit', points, reason: 'نقاط تجربة' })
      .expect(201);
  }

  const add = (user: TestUser, body: Record<string, unknown>) =>
    w.catalog.http
      .post('/v1/customer/cart/items')
      .set(...bearer(user))
      .send(body);

  const adhaLine = (
    vendor: AdhaVendor,
    quantity = 1,
    cuttingStyleId = quarters,
    extra: Record<string, unknown> = {},
  ) => ({
    productId: vendor.productId,
    sizeId: vendor.sizeId,
    cuttingStyleId,
    packaging: null,
    exclusionItemIds: [],
    quantity,
    ...extra,
  });

  async function regLine(productId: string, extra: object = {}) {
    return {
      productId,
      sizeId: await sizeOf(productId),
      cuttingStyleId: quarters,
      packaging: null,
      exclusionItemIds: [],
      quantity: 1,
      ...extra,
    };
  }

  const cartOf = async (user: TestUser): Promise<CartBody> =>
    (
      await w.catalog.http
        .get('/v1/customer/cart')
        .set(...bearer(user))
        .expect(200)
    ).body as CartBody;

  const fulfil = (user: TestUser, body: Record<string, unknown>) =>
    w.catalog.http
      .patch('/v1/customer/cart/fulfilment')
      .set(...bearer(user))
      .send(body);

  async function addressOf(user: TestUser): Promise<string> {
    return once(`address-${user.userId}`, async () => {
      const res = await w.catalog.http
        .post('/v1/customer/addresses')
        .set(...bearer(user))
        .send({ label: 'البيت', location: INSIDE, city: 'الرياض' })
        .expect(201);
      return (res.body as { id: string }).id;
    });
  }

  const slotId = (date: string, start: string): string => {
    const id = season.days
      .find((one) => one.date === date)
      ?.slots.find((slot) => slot.start === start)?.id;
    if (id === undefined) throw new Error(`No slot ${date} ${start}`);
    return id;
  };

  /** Chooses the slot for the cart, delivery (with an address) or pickup, expecting `status`. */
  async function choose(
    user: TestUser,
    date: string,
    start: string,
    method: 'delivery' | 'pickup' = 'delivery',
    status = 200,
  ): Promise<request.Response> {
    return fulfil(user, {
      method,
      date,
      slotId: slotId(date, start),
      ...(method === 'delivery' ? { addressId: await addressOf(user) } : {}),
    }).expect(status);
  }

  /** The cart holds `quantity` of the vendor's sheep with the cut, the slot chosen. */
  async function book(
    user: TestUser,
    vendor: AdhaVendor,
    date: string,
    start: string,
    {
      quantity = 1,
      cut = quarters,
      method = 'delivery',
    }: { quantity?: number; cut?: string; method?: 'pickup' | 'delivery' } = {},
  ) {
    await add(user, adhaLine(vendor, quantity, cut)).expect(200);
    await choose(user, date, start, method);
  }

  const place = (
    user: TestUser,
    body: object = { paymentMethod: 'card' },
    key: string = randomUUID(),
  ): request.Test =>
    w.catalog.http
      .post('/v1/customer/orders')
      .set(...bearer(user))
      .set('Idempotency-Key', key)
      .send(body);

  async function capture(paymentId: string) {
    const captured = fake.resolve(paymentId, 'captured');
    if (captured === null) throw new Error('Missing fake session');
    const send = () =>
      w.catalog.http
        .post('/v1/webhooks/payments/fake')
        .set('Content-Type', 'application/json')
        .set(
          'x-fake-payment-signature',
          captured.headers['x-fake-payment-signature'],
        )
        .send(captured.rawBody.toString('utf8'))
        .expect(200);
    await send();
    return send;
  }

  /** W1 on the slot: 1 × quarters, delivery, card captured; a confirmed order. */
  async function w1(
    user: TestUser,
    vendor: AdhaVendor,
    date = E1,
    start = '07:00',
  ): Promise<OrderBody> {
    await book(user, vendor, date, start);
    const placed = (await place(user).expect(201)).body as PlacedBody;
    if (placed.payment === null) throw new Error('Missing card payment');
    await capture(placed.payment.id);
    const order = await orderOf(user, placed.order.id);
    expect(order.status).toBe('confirmed');
    return order;
  }

  /** W1 placed by card and never paid: a pending_payment order. */
  async function unpaid(
    user: TestUser,
    vendor: AdhaVendor,
    date = E1,
    start = '07:00',
  ): Promise<PlacedBody> {
    await book(user, vendor, date, start);
    const placed = (await place(user).expect(201)).body as PlacedBody;
    expect(placed.order.status).toBe('pending_payment');
    return placed;
  }

  /** W2 on the slot: 2 × fridge cut, pickup, paid whole from the wallet (credited if short). */
  async function w2(
    user: TestUser,
    vendor: AdhaVendor,
    date = E1,
    start = '07:00',
  ): Promise<OrderBody> {
    await book(user, vendor, date, start, {
      quantity: 2,
      cut: fridge,
      method: 'pickup',
    });
    const balance = await walletOf(user);
    if (balance < 333_000) await credit(user, 333_000 - balance);
    const placed = (await place(user, { paymentMethod: 'wallet' }).expect(201))
      .body as PlacedBody;
    expect(placed.order.status).toBe('confirmed');
    return placed.order;
  }

  const walletOf = async (user: TestUser): Promise<number> =>
    (
      (
        await w.catalog.http
          .get('/v1/customer/wallet')
          .set(...bearer(user))
          .expect(200)
      ).body as { balanceHalalas: number }
    ).balanceHalalas;

  const pointsOf = async (user: TestUser): Promise<number> =>
    (
      (
        await w.catalog.http
          .get('/v1/customer/points')
          .set(...bearer(user))
          .expect(200)
      ).body as { balancePoints: number }
    ).balancePoints;

  const vendorDays = (vendor: AdhaVendor) =>
    w.catalog.http
      .get('/v1/public/adha-season/days')
      .query({ vendorId: vendor.vendorId });

  async function slotLeft(
    vendor: AdhaVendor,
    date: string,
    start: string,
  ): Promise<SlotLeft> {
    const res = await vendorDays(vendor).expect(200);
    const slot = (res.body as VendorDays).days
      .find((one) => one.date === date)
      ?.slots.find((one) => one.start === start);
    if (slot === undefined) throw new Error(`No slot ${date} ${start}`);
    return slot;
  }
  const remaining = async (vendor: AdhaVendor, date: string, start: string) =>
    (await slotLeft(vendor, date, start)).remaining;

  /** The stored `carcasses_booked` of (slot, vendor). */
  const bookedRaw = async (
    vendor: AdhaVendor,
    date: string,
    start: string,
  ): Promise<number> =>
    (
      await prisma.adhaSlotBooking.findUnique({
        where: {
          slotId_vendorId: {
            slotId: slotId(date, start),
            vendorId: vendor.vendorId,
          },
        },
      })
    )?.carcassesBooked ?? 0;

  const checkoutDays = async (user: TestUser, method: string) =>
    (
      (
        await w.catalog.http
          .get('/v1/customer/checkout/days')
          .query({ method })
          .set(...bearer(user))
          .expect(200)
      ).body as { items: CheckoutDay[] }
    ).items;

  const paymentMethods = async (user: TestUser): Promise<PaymentMethods> =>
    (
      await w.catalog.http
        .get('/v1/customer/checkout/payment-methods')
        .set(...bearer(user))
        .expect(200)
    ).body as PaymentMethods;

  const orderOf = async (user: TestUser, id: string): Promise<OrderBody> =>
    (
      await w.catalog.http
        .get(`/v1/customer/orders/${id}`)
        .set(...bearer(user))
        .expect(200)
    ).body as OrderBody;

  const adminOrder = async (id: string): Promise<OrderBody> =>
    (
      await w.catalog.http
        .get(`/v1/admin/orders/${id}`)
        .set(...bearer(admin))
        .expect(200)
    ).body as OrderBody;

  const customerCancel = (
    user: TestUser,
    orderId: string,
    refundTo = 'wallet',
  ) =>
    w.catalog.http
      .post(`/v1/customer/orders/${orderId}/cancel`)
      .set(...bearer(user))
      .set('Idempotency-Key', randomUUID())
      .send({ reason: 'changed_mind', refundTo });

  const quote = (user: TestUser, orderId: string) =>
    w.catalog.http
      .get(`/v1/customer/orders/${orderId}/cancellation-quote`)
      .set(...bearer(user));

  const adminCancel = (orderId: string, extra: object = {}) =>
    w.catalog.http
      .post(`/v1/admin/orders/${orderId}/cancel`)
      .set(...bearer(admin))
      .send({ reason: 'طلب العميل بالهاتف', refundTo: 'card', ...extra });

  const transition = (owner: TestUser, id: string, to: string) =>
    w.catalog.http
      .post(`/v1/vendor/orders/${id}/transition`)
      .set(...bearer(owner))
      // An Adha order starts preparing only with its slaughter time (freshness).
      // Cancelling needs a note.
      .send(
        to === 'preparing'
          ? { to, slaughteredAt: clock.now().toISOString() }
          : to === 'cancelled'
            ? { to, note: 'ما نقدر نجهز الطلب' }
            : { to },
      );
  async function moveTo(owner: TestUser, id: string, ...steps: string[]) {
    for (const to of steps) await transition(owner, id, to).expect(200);
  }

  async function publicIds(query: Record<string, string>): Promise<string[]> {
    await invalidate();
    return (
      (await w.catalog.http.get('/v1/public/products').query(query).expect(200))
        .body as { items: { id: string }[] }
    ).items.map(({ id }) => id);
  }

  const methodsOf = (body: PaymentMethods) =>
    body.items.map((item) => item.method);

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
  const runFinanceFeed = (orderIds: string[]) =>
    new ProcessFinanceFeedUseCase(
      new OutboxFinanceFeed(ownStore(orderIds)),
      app.get(AccrueOrderSaleUseCase),
      app.get(ReverseOrderRefundUseCase),
      app.get(AccrueVisitEarningUseCase),
      app.get(TransactionRunner),
    ).execute();
  const runPointsFeed = (orderIds: string[]) =>
    new ProcessOrderPointsFeedUseCase(
      new OutboxOrderPointsFeed(ownStore(orderIds)),
      app.get(ApplyOrderPointsUseCase),
    ).execute();

  const board = (user: TestUser, vendorId?: string) =>
    w.catalog.http
      .get('/v1/admin/adha-season/board')
      .query(vendorId === undefined ? {} : { vendorId })
      .set(...bearer(user));
  const boardSlot = (body: BoardBody, date: string, start: string) =>
    body.days
      .find((one) => one.date === date)
      ?.slots.find((slot) => slot.id === slotId(date, start));

  /** The CSV's rows, the BOM checked and taken off (RFC 4180 quoting, CRLF). */
  function csvRows(content: string): string[][] {
    expect(content.startsWith('\uFEFF')).toBe(true);
    const text = content.slice(1);
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"' && text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else if (ch === '"') quoted = false;
        else cell += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' && text[i + 1] === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i += 1;
      } else {
        // A bare LF would be a line end the export must not write.
        expect(ch).not.toBe('\n');
        cell += ch;
      }
    }
    expect(cell).toBe('');
    return rows;
  }

  // ===================================================== season state (FR-ADH-01)

  describe('season state', () => {
    it('ADH-01 before the season opens: no season (404), then saved inactive; nothing Adha is offered', async () => {
      const vendor = await v1();
      const user = await customer('adh-01');
      await removeSeason();
      clock.set(new Date('2027-05-01T09:00:00.000Z'));

      const none = await getSeason().expect(404);
      expect(codeOf(none.body)).toBe('NOT_FOUND');
      const early = await seasonAction('activate').expect(404);
      expect(codeOf(early.body)).toBe('NOT_FOUND');
      expect(codeOf((await publicSeason().expect(404)).body)).toBe('NOT_FOUND');

      await putSeason(seasonBody()).expect(200);
      expect((await getSeason().expect(200)).body).toMatchObject({
        isActive: false,
        phase: 'closed',
      });
      expect(codeOf((await publicSeason().expect(404)).body)).toBe('NOT_FOUND');
      expect(await publicIds({ vendorId: vendor.vendorId })).not.toContain(
        vendor.productId,
      );
      await w.catalog.http
        .get(`/v1/public/products/${vendor.productId}`)
        .expect(404);
      const added = await add(user, adhaLine(vendor)).expect(409);
      expect(codeOf(added.body)).toBe('PRODUCT_UNAVAILABLE');
      const cart = await cartOf(user);
      expect(cart.lines).toEqual([]);
      expect(cart.totalHalalas).toBe(0);
    });

    it('ADH-02 admin opens the season: each answer equals the next GET, audited once, shown publicly at once', async () => {
      await removeSeason();
      const saved = (await putSeason(seasonBody()).expect(200))
        .body as SeasonBody;
      expect((await getSeason().expect(200)).body).toEqual(saved);
      const activated = (await seasonAction('activate').expect(200))
        .body as SeasonBody;
      expect(activated.isActive).toBe(true);
      expect((await getSeason().expect(200)).body).toEqual(activated);
      expect((await seasonAction('activate').expect(200)).body).toEqual(
        activated,
      );

      const audits = await prisma.auditLog.findMany({
        where: { entityId: saved.id },
        select: { action: true, actorId: true, before: true, after: true },
      });
      const updated = audits.filter(
        (row) => row.action === 'adha.season.updated',
      );
      expect(updated).toHaveLength(1);
      expect(updated[0]?.actorId).toBe(admin.userId);
      // The first save: nothing before, the whole season after.
      expect(updated[0]?.before).toBeNull();
      expect(updated[0]?.after).toEqual(expect.any(Object));
      expect(
        audits.filter((row) => row.action === 'adha.season.activated'),
      ).toEqual([expect.objectContaining({ actorId: admin.userId })]);

      const shown = (await publicSeason().expect(200)).body as {
        days: {
          date: string;
          label: Name;
          hijriDay: number;
          slots: object[];
        }[];
      };
      expect(
        shown.days.map(({ date, label, hijriDay }) => [
          date,
          label.ar,
          hijriDay,
        ]),
      ).toEqual([
        [E1, 'يوم العيد', 10],
        [E2, 'أول أيام التشريق', 11],
        [E3, 'ثاني أيام التشريق', 12],
        [E4, 'ثالث أيام التشريق', 13],
      ]);
      for (const one of shown.days)
        for (const slot of one.slots)
          expect(Object.keys(slot).sort()).toEqual(['end', 'start']);

      // No server cache: an admin change shows on the next read.
      const changed = seasonBody();
      (changed.days[3] as { slots: { end: string }[] }).slots[0].end = '13:00';
      await putSeason(changed).expect(200);
      const next = (await publicSeason().expect(200)).body as typeof shown;
      expect(next.days[3]?.slots).toEqual([{ start: '08:00', end: '13:00' }]);
    });

    it('ADH-03 open: an Adha cart is offered season days only, with labels and slots; pickup leaves out E2', async () => {
      const vendor = await v1();
      const user = await customer('adh-03');
      await add(user, adhaLine(vendor)).expect(200);

      const delivery = await checkoutDays(user, 'delivery');
      expect(
        delivery.map(({ date, label, hijriDay }) => ({
          date,
          label,
          hijriDay,
        })),
      ).toEqual([
        { date: E1, label: { ar: 'يوم العيد', en: 'Eid day' }, hijriDay: 10 },
        {
          date: E2,
          label: { ar: 'أول أيام التشريق', en: '1st day of Tashreeq' },
          hijriDay: 11,
        },
        {
          date: E3,
          label: { ar: 'ثاني أيام التشريق', en: '2nd day of Tashreeq' },
          hijriDay: 12,
        },
        {
          date: E4,
          label: { ar: 'ثالث أيام التشريق', en: '3rd day of Tashreeq' },
          hijriDay: 13,
        },
      ]);
      for (const one of delivery) {
        expect(one.slots?.length).toBeGreaterThan(0);
        expect(one.slots?.every((slot) => slot.remaining === 2)).toBe(true);
      }
      expect(delivery[0]?.window).toEqual({ start: '07:00', end: '17:00' });
      const pickup = await checkoutDays(user, 'pickup');
      expect(pickup.map((one) => one.date)).toEqual([E1, E3, E4]);
    });

    it('ADH-04 open: a regular cart keeps the regular days D0 to D+13, without season fields', async () => {
      const user = await customer('adh-04');
      await add(user, await regLine(await pReg())).expect(200);
      const delivery = await checkoutDays(user, 'delivery');
      expect(delivery.map((one) => one.date)).toEqual(
        Array.from({ length: 14 }, (_, i) =>
          new Date(Date.UTC(2027, 4, 10 + i)).toISOString().slice(0, 10),
        ),
      );
      for (const one of delivery)
        expect(one).toMatchObject({ label: null, hijriDay: null, slots: null });
      expect(delivery[0]).toMatchObject({ isAvailable: true, reason: null });
    });

    it('ADH-05 cut-off, before: at 2027-05-13 19:59 Riyadh E1 is still available', async () => {
      const vendor = await v1();
      const user = await customer('adh-05');
      await add(user, adhaLine(vendor)).expect(200);
      clock.set(new Date('2027-05-13T16:59:00.000Z'));
      const delivery = await checkoutDays(user, 'delivery');
      expect(delivery.find((one) => one.date === E1)).toMatchObject({
        isAvailable: true,
        reason: null,
      });
    });

    it('ADH-06 cut-off, after: at 20:01 E1 is PAST_CUTOFF, E2 first, and the fulfilment refuses E1', async () => {
      const vendor = await v1();
      const user = await customer('adh-06');
      await add(user, adhaLine(vendor)).expect(200);
      const addressId = await addressOf(user);
      clock.set(new Date('2027-05-13T17:01:00.000Z'));
      const delivery = await checkoutDays(user, 'delivery');
      expect(delivery.find((one) => one.date === E1)).toMatchObject({
        isAvailable: false,
        reason: 'PAST_CUTOFF',
      });
      expect(delivery.find((one) => one.isAvailable)?.date).toBe(E2);
      const refused = await fulfil(user, {
        method: 'delivery',
        addressId,
        date: E1,
        slotId: slotId(E1, '07:00'),
      }).expect(409);
      expect(refused.body).toMatchObject({
        code: 'DAY_NOT_AVAILABLE',
        details: { reason: 'PAST_CUTOFF' },
      });
    });

    // Plan vs code (reported, #136): once the phase is closed the code answers no days at all
    // (`items: []`, list-checkout-days.use-case.ts), where the plan expects PAST_CUTOFF.
    it('ADH-07 last booking date, the Riyadh midnight edge: 23:59:59 places, 00:00 is closed', async () => {
      const vendor = await v1();
      const first = await customer('adh-07-a');
      const second = await customer('adh-07-b');
      await book(first, vendor, E4, '08:00');
      await book(second, vendor, E4, '08:00');

      clock.set(new Date('2027-05-13T20:59:59.000Z'));
      expect((await publicSeason().expect(200)).body).toMatchObject({
        phase: 'direct',
      });
      const placed = (await place(first).expect(201)).body as PlacedBody;
      expect(placed.order).toMatchObject({
        status: 'pending_payment',
        totalHalalas: 167_500,
      });
      expect(placed.payment?.amountHalalas).toBe(167_500);

      clock.set(new Date('2027-05-13T21:00:00.000Z'));
      expect((await publicSeason().expect(200)).body).toMatchObject({
        phase: 'closed',
      });
      const cart = await cartOf(second);
      expect(cart.lines).toEqual([
        expect.objectContaining({ isAvailable: false }),
      ]);
      const refused = await place(second).expect(409);
      expect(codeOf(refused.body)).toBe('ITEM_UNAVAILABLE');
      // Manager decision (#136): the closed line leaves no days, as with the flag off (ADH-64).
      expect(await checkoutDays(second, 'delivery')).toEqual([]);
      expect(
        await prisma.order.count({ where: { userId: second.userId } }),
      ).toBe(0);
      expect(await bookedRaw(vendor, E4, '08:00')).toBe(1);
    });

    it('ADH-08 booking closed while the Eid days run: products hidden, existing orders keep moving', async () => {
      const vendor = await v1();
      const orders = [
        await w1(await customer('adh-08-a'), vendor, E2, '08:00'),
        await w1(await customer('adh-08-b'), vendor, E3, '08:00'),
        await w1(await customer('adh-08-c'), vendor, E4, '08:00'),
      ];
      clock.set(new Date('2027-05-17T07:00:00.000Z'));

      expect((await publicSeason().expect(200)).body).toMatchObject({
        phase: 'closed',
      });
      expect(await publicIds({ vendorId: vendor.vendorId })).not.toContain(
        vendor.productId,
      );
      const late = await customer('adh-08-late');
      expect(codeOf((await add(late, adhaLine(vendor)).expect(409)).body)).toBe(
        'PRODUCT_UNAVAILABLE',
      );
      const list = (
        await w.catalog.http
          .get('/v1/vendor/orders')
          .set(...bearer(vendor.owner))
          .expect(200)
      ).body as { items: { id: string }[] };
      expect(list.items.map(({ id }) => id).sort()).toEqual(
        orders.map(({ id }) => id).sort(),
      );
      await moveTo(vendor.owner, orders[0].id, 'preparing', 'ready');
      expect((await adminOrder(orders[0].id)).status).toBe('ready');
    });

    it('ADH-09 after the season: public closed, nothing to add, past orders readable, re-activation ADHA_SEASON_ENDED', async () => {
      const vendor = await v1();
      const user = await customer('adh-09');
      const order = await w1(user, vendor);
      clock.set(new Date('2027-05-20T09:00:00.000Z'));

      expect((await publicSeason().expect(200)).body).toMatchObject({
        phase: 'closed',
      });
      const late = await customer('adh-09-late');
      expect(codeOf((await add(late, adhaLine(vendor)).expect(409)).body)).toBe(
        'PRODUCT_UNAVAILABLE',
      );
      for (const [path, reader] of [
        [`/v1/customer/orders/${order.id}`, user],
        [`/v1/vendor/orders/${order.id}`, vendor.owner],
        [`/v1/admin/orders/${order.id}`, admin],
      ] as const)
        await w.catalog.http
          .get(path)
          .set(...bearer(reader))
          .expect(200);
      await seasonAction('deactivate').expect(200);
      const ended = await seasonAction('activate').expect(409);
      expect(codeOf(ended.body)).toBe('ADHA_SEASON_ENDED');
    });

    it('ADH-10 admin deactivates mid-season: audited, the cart blocked, public 404, placed orders untouched', async () => {
      const vendor = await v1();
      const placed = await w1(await c2(), vendor, E1, '13:00');
      const user = await c1();
      await book(user, vendor, E1, '07:00');

      const deactivations = () =>
        prisma.auditLog.count({
          where: { action: 'adha.season.deactivated', entityId: season.id },
        });
      const before = await deactivations();
      await seasonAction('deactivate').expect(200);
      expect(await deactivations()).toBe(before + 1);
      const cart = await cartOf(user);
      expect(cart.lines).toEqual([
        expect.objectContaining({ isAvailable: false }),
      ]);
      expect(cart.issues).toEqual([
        expect.objectContaining({
          code: 'ITEM_UNAVAILABLE',
          lineId: cart.lines[0]?.id,
        }),
      ]);
      expect(cart.canCheckout).toBe(false);
      const refused = await place(user).expect(409);
      expect(codeOf(refused.body)).toBe('ITEM_UNAVAILABLE');
      expect(await walletOf(user)).toBe(400_000);
      expect(await prisma.order.count({ where: { userId: user.userId } })).toBe(
        0,
      );
      expect(
        await prisma.payment.count({
          where: { order: { userId: user.userId } },
        }),
      ).toBe(0);
      expect(codeOf((await publicSeason().expect(404)).body)).toBe('NOT_FOUND');
      expect((await adminOrder(placed.id)).status).toBe('confirmed');
    });

    it('ADH-11 disallowed cut: E1 refuses minced (CUT_NOT_ALLOWED, ADHA_CUT_NOT_ALLOWED), E2 takes it', async () => {
      const vendor = await v1();
      const user = await customer('adh-11');
      const cart = (await add(user, adhaLine(vendor, 1, minced)).expect(200))
        .body as CartBody;
      const delivery = await checkoutDays(user, 'delivery');
      expect(delivery.find((one) => one.date === E1)).toMatchObject({
        isAvailable: false,
        reason: 'CUT_NOT_ALLOWED',
      });
      const refused = await choose(user, E1, '07:00', 'delivery', 422);
      const error = refused.body as ErrorResponseBody & {
        details: { date: string; lineIds: string[]; allowedCutIds: string[] };
      };
      expect(error.code).toBe('ADHA_CUT_NOT_ALLOWED');
      expect(error.details.date).toBe(E1);
      expect(error.details.lineIds).toEqual([cart.lines[0]?.id]);
      expect([...error.details.allowedCutIds].sort()).toEqual(
        [quarters, fridge].sort(),
      );
      expect((await cartOf(user)).fulfilment).toBeNull();
      await choose(user, E2, '08:00', 'delivery');
    });

    it('ADH-12 method not allowed that day: pickup on delivery-only E2 is FULFILMENT_NOT_SUPPORTED', async () => {
      const vendor = await v1();
      const user = await customer('adh-12');
      await add(user, adhaLine(vendor)).expect(200);
      const refused = await choose(user, E2, '08:00', 'pickup', 422);
      expect(codeOf(refused.body)).toBe('FULFILMENT_NOT_SUPPORTED');
    });

    it('ADH-13 PUT validation: each range refused with its constraint, the saved season unchanged', async () => {
      const before = (await getSeason().expect(200)).body as unknown;
      const base = seasonBody();
      const days = base.days as {
        date: string;
        allowedCutIds: string[];
        slots: { start: string; end: string; capacity: number }[];
      }[];
      const withDays = (change: (copy: typeof days) => void) => {
        const copy = structuredClone(days);
        change(copy);
        return { ...base, days: copy };
      };
      const cases: [object, string | RegExp, string][] = [
        [
          withDays((d) => (d[3].date = '2027-05-20')),
          'days.3.date',
          'outsideEidDays',
        ],
        [
          withDays((d) => (d[1].date = E1)),
          /^days\.[01]\.date$/,
          'isNotRepeated',
        ],
        [
          withDays((d) => (d[0].slots[0].capacity = 0)),
          'days.0.slots.0.capacity',
          'min',
        ],
        [
          withDays(
            (d) =>
              (d[0].slots[1] = { start: '10:00', end: '12:00', capacity: 2 }),
          ),
          /^days\.0\.slots\.[01]$/,
          'overlaps',
        ],
        [
          withDays(
            (d) =>
              (d[0].slots[0] = { start: '11:00', end: '07:00', capacity: 2 }),
          ),
          'days.0.slots.0.end',
          'endBeforeStart',
        ],
        [
          { ...base, lastBookingDate: '2027-05-20' },
          'lastBookingDate',
          'afterLastDay',
        ],
        [
          withDays((d) => (d[0].allowedCutIds = [randomUUID()])),
          /^days\.0\.allowedCutIds/,
          'unknownCut',
        ],
        [
          { ...base, cancelUntilHoursBefore: 169 },
          'cancelUntilHoursBefore',
          'max',
        ],
        [{ ...base, hijriYear: 1439 }, 'hijriYear', 'min'],
      ];
      for (const [body, field, constraint] of cases) {
        const res = await putSeason(body).expect(400);
        const error = res.body as ErrorResponseBody & {
          details: { field: string; constraints: string[] }[];
        };
        expect({ constraint, code: error.code }).toEqual({
          constraint,
          code: 'VALIDATION_FAILED',
        });
        expect(error.details).toContainEqual({
          field:
            typeof field === 'string'
              ? field
              : (expect.stringMatching(field) as string),
          constraints: expect.arrayContaining([constraint]) as string[],
        });
      }
      expect((await getSeason().expect(200)).body).toEqual(before);
    });

    it('ADH-14 phase boundaries: closed, early, early, direct, direct, closed; products only while early or direct, same price', async () => {
      const vendor = await v1();
      const expected: [string, string][] = [
        ['2027-05-02T20:59:59.000Z', 'closed'],
        ['2027-05-02T21:00:00.000Z', 'early'],
        ['2027-05-06T20:59:58.000Z', 'early'],
        ['2027-05-06T20:59:59.000Z', 'direct'],
        ['2027-05-13T20:59:59.000Z', 'direct'],
        ['2027-05-13T21:00:00.000Z', 'closed'],
      ];
      const seen: [string, string][] = [];
      for (const [instant, phase] of expected) {
        clock.set(new Date(instant));
        const shown = (await publicSeason().expect(200)).body as {
          phase: string;
        };
        seen.push([instant, shown.phase]);
        const listed = (
          await publicIds({ vendorId: vendor.vendorId })
        ).includes(vendor.productId);
        expect({ instant, listed }).toEqual({
          instant,
          listed: phase !== 'closed',
        });
        if (phase !== 'closed') {
          const detail = await w.catalog.http
            .get(`/v1/public/products/${vendor.productId}`)
            .expect(200);
          expect(
            (detail.body as { sizes: { priceHalalas: number }[] }).sizes[0]
              ?.priceHalalas,
          ).toBe(PRICE);
        }
      }
      expect(seen).toEqual(expected);
    });

    it('ADH-15 PUT business refusals over V1 E1-AM booked 2; a wider slot keeps its id and bookings', async () => {
      const vendor = await v1();
      await w2(await c1(), vendor);
      const before = (await getSeason().expect(200)).body as unknown;
      const base = seasonBody();
      const days = base.days as {
        slots: { start: string; end: string; capacity: number }[];
      }[];
      const withE1Am = (
        slot: { start: string; end: string; capacity: number } | null,
      ) => {
        const copy = structuredClone(days);
        if (slot === null) copy[0].slots.splice(0, 1);
        else copy[0].slots[0] = slot;
        return { ...base, days: copy };
      };

      const dropped = await putSeason(withE1Am(null)).expect(409);
      expect(dropped.body).toMatchObject({
        code: 'ADHA_SLOT_HAS_BOOKINGS',
        details: { date: E1, start: '07:00', booked: 2 },
      });
      const below = await putSeason(
        withE1Am({ start: '07:00', end: '11:00', capacity: 1 }),
      ).expect(409);
      expect(below.body).toMatchObject({
        code: 'ADHA_CAPACITY_BELOW_BOOKED',
        details: { capacity: 1, maxVendorBooked: 2 },
      });
      const emptied = await putSeason({ ...base, days: [] }).expect(409);
      expect(codeOf(emptied.body)).toBe('ADHA_SEASON_EMPTIED');
      expect((await getSeason().expect(200)).body).toEqual(before);

      const wider = (
        await putSeason(
          withE1Am({ start: '07:00', end: '12:00', capacity: 3 }),
        ).expect(200)
      ).body as SeasonBody;
      expect(wider.days.find((one) => one.date === E1)?.slots[0]).toMatchObject(
        { id: slotId(E1, '07:00'), end: '12:00', capacity: 3 },
      );
      expect(await bookedRaw(vendor, E1, '07:00')).toBe(2);
    });

    it('ADH-16 cook option on a no-cooking day: E1 ADHA_COOKING_NOT_ALLOWED, E2 priced 187 500 with VAT 24 457', async () => {
      await setFlag('kitchens', true);
      const suffix = randomUUID().slice(0, 8);
      const dish = (
        await w.catalog.http
          .post('/v1/admin/dishes')
          .set(...bearer(admin))
          .send({
            name: { ar: `كبسة ${suffix}`, en: `Kabsa ${suffix}` },
            servesPeople: 10,
            costHalalas: 10_000,
          })
          .expect(201)
      ).body as { id: string };
      w.dishIds.push(dish.id);
      const kitchen = (
        await w.catalog.http
          .post('/v1/admin/kitchens')
          .set(...bearer(admin))
          .send({
            name: { ar: `مطبخ ${suffix}`, en: `Kitchen ${suffix}` },
            city: 'الرياض',
            address: 'حي الملقا، الرياض',
            location: { lat: 24.7136, lng: 46.6753 },
            // It serves the customers' zone: a cook day needs a fitting kitchen (QA K-3).
            zoneIds: [zoneId],
            dishIds: [dish.id],
            dailyCapacity: 50,
          })
          .expect(201)
      ).body as { id: string };
      w.kitchenIds.push(kitchen.id);
      // Manager decision (#136): cook options are JAZLA's only (COOKING_PLATFORM_ONLY), so
      // the row uses P-ADH-J, JAZLA's own Adha product, set up through HTTP.
      const image = await w.catalog.image(admin, 'admin');
      const created = await w.catalog.http
        .post('/v1/admin/products')
        .set(...bearer(admin))
        .send({ ...adhaBody(), imageMediaIds: [image] })
        .expect(201);
      const productId = (created.body as { id: string }).id;
      w.catalog.rememberProduct(productId);
      await w.catalog.http
        .post(`/v1/admin/products/${productId}/publish`)
        .set(...bearer(admin))
        .expect(200);
      await w.catalog.http
        .put(`/v1/admin/products/${productId}/cooking`)
        .set(...bearer(admin))
        .send({ cookOptions: [{ dishId: dish.id, extraPriceHalalas: 20_000 }] })
        .expect(200);
      const user = await customer('adh-16');
      const cart = (
        await add(user, {
          productId,
          sizeId: await sizeOf(productId),
          cuttingStyleId: quarters,
          packaging: null,
          exclusionItemIds: [],
          quantity: 1,
          cookDishId: dish.id,
        }).expect(200)
      ).body as CartBody;

      const refused = await choose(user, E1, '07:00', 'delivery', 422);
      expect(refused.body).toMatchObject({
        code: 'ADHA_COOKING_NOT_ALLOWED',
        details: { date: E1, lineIds: [cart.lines[0]?.id] },
      });
      expect(
        (await checkoutDays(user, 'delivery')).find((one) => one.date === E1),
      ).toMatchObject({ isAvailable: false, reason: 'COOKING_NOT_ALLOWED' });
      const ok = (await choose(user, E2, '08:00', 'delivery')).body as CartBody;
      expect(ok).toMatchObject({
        subtotalHalalas: 185_000,
        deliveryFeeHalalas: DELIVERY_FEE,
        totalHalalas: 187_500,
        vatHalalas: 24_457,
      });
    });

    it('ADH-17 slot required: missing, notOnDate, notAdhaCart (ADHA_SLOT_REQUIRED)', async () => {
      const vendor = await v1();
      const user = await customer('adh-17');
      await add(user, adhaLine(vendor)).expect(200);
      const addressId = await addressOf(user);
      const missing = await fulfil(user, {
        method: 'delivery',
        addressId,
        date: E1,
      }).expect(422);
      expect(missing.body).toMatchObject({
        code: 'ADHA_SLOT_REQUIRED',
        details: { reason: 'missing' },
      });
      const notOnDate = await fulfil(user, {
        method: 'delivery',
        addressId,
        date: E1,
        slotId: slotId(E2, '08:00'),
      }).expect(422);
      expect(notOnDate.body).toMatchObject({
        code: 'ADHA_SLOT_REQUIRED',
        details: { reason: 'notOnDate' },
      });

      const plain = await customer('adh-17-regular');
      await add(plain, await regLine(await pReg())).expect(200);
      const notAdha = await fulfil(plain, {
        method: 'pickup',
        date: '2027-05-11',
        slotId: slotId(E1, '07:00'),
      }).expect(422);
      expect(notAdha.body).toMatchObject({
        code: 'ADHA_SLOT_REQUIRED',
        details: { reason: 'notAdhaCart' },
      });
    });
  });

  // ====================== capacity per slot and per vendor (Adha booking at capacity)

  describe('Adha booking at capacity', () => {
    /** ADH-20's state: C1's W2 (2 sheep, wallet) fills V1 E1-AM. */
    async function fillV1Morning() {
      const vendor = await v1();
      const user = await c1();
      const order = await w2(user, vendor);
      return { vendor, user, order };
    }

    it('ADH-20 slot fills: W2 confirmed at once from the wallet; V1 E1-AM 0 left, E1 still open; DAY_FULL', async () => {
      const { vendor, user, order } = await fillV1Morning();
      expect(order).toMatchObject({
        status: 'confirmed',
        totalHalalas: 333_000,
      });
      expect(order.history.map(({ from, to }) => [from, to])).toEqual([
        [null, 'new'],
        ['new', 'confirmed'],
      ]);
      expect(await walletOf(user)).toBe(400_000 - 333_000);

      const other = await c2();
      await add(other, adhaLine(vendor)).expect(200);
      const e1 = (await checkoutDays(other, 'delivery')).find(
        (one) => one.date === E1,
      );
      expect(e1).toMatchObject({ isAvailable: true });
      expect(e1?.slots).toEqual([
        expect.objectContaining({
          id: slotId(E1, '07:00'),
          remaining: 0,
          isAvailable: false,
        }),
        expect.objectContaining({
          id: slotId(E1, '13:00'),
          remaining: 2,
          isAvailable: true,
        }),
      ]);
      expect(await slotLeft(vendor, E1, '07:00')).toMatchObject({
        remaining: 0,
        isAvailable: false,
      });
      const full = await choose(other, E1, '07:00', 'delivery', 409);
      expect(full.body).toMatchObject({
        code: 'DAY_FULL',
        details: { slotId: slotId(E1, '07:00'), remaining: 0 },
      });
    });

    it('ADH-21 another vendor’s same slot is free: C2 books V2 E1-AM by card, confirmed on the webhook', async () => {
      await fillV1Morning();
      const other = await v2();
      const user = await c2();
      await book(user, other, E1, '07:00');
      const placed = (await place(user).expect(201)).body as PlacedBody;
      expect(placed.order.status).toBe('pending_payment');
      expect(placed.payment?.amountHalalas).toBe(167_500);
      await capture(placed.payment!.id);
      expect((await orderOf(user, placed.order.id)).status).toBe('confirmed');
      expect(await remaining(other, E1, '07:00')).toBe(1);
    });

    it('ADH-22 the same vendor’s other slot is free: C2 books V1 E1-PM; E1-AM stays 0', async () => {
      const { vendor } = await fillV1Morning();
      const user = await c2();
      const order = await w1(user, vendor, E1, '13:00');
      expect(order.totalHalalas).toBe(167_500);
      expect(await remaining(vendor, E1, '13:00')).toBe(1);
      expect(await remaining(vendor, E1, '07:00')).toBe(0);
    });

    it('ADH-23 two parallel orders for the last place: one 201, one 409 DAY_FULL', async () => {
      const vendor = await v1();
      await w1(await customer('adh-23-first'), vendor, E2, '08:00');
      const a = await c1();
      const b = await c2();
      await book(a, vendor, E2, '08:00');
      await book(b, vendor, E2, '08:00');
      const movements = async () => ({
        wallet: await prisma.walletTransaction.count({
          where: { wallet: { userId: { in: [a.userId, b.userId] } } },
        }),
        points: await prisma.pointsTransaction.count({
          where: { userId: { in: [a.userId, b.userId] } },
        }),
      });
      const before = await movements();

      const results = await Promise.all([place(a), place(b)]);

      expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
      const won = results.find((res) => res.status === 201);
      const lost = results.find((res) => res.status === 409);
      expect((won?.body as PlacedBody).order.status).toBe('pending_payment');
      expect((won?.body as PlacedBody).payment?.amountHalalas).toBe(167_500);
      expect(lost?.body).toMatchObject({ code: 'DAY_FULL' });
      const loser = results[0] === lost ? a : b;
      expect(
        await prisma.payment.count({
          where: { order: { userId: loser.userId } },
        }),
      ).toBe(0);
      expect(
        await prisma.order.count({ where: { userId: loser.userId } }),
      ).toBe(0);
      expect(await movements()).toEqual(before);
      expect(await bookedRaw(vendor, E2, '08:00')).toBe(2);
    });

    it('ADH-24 the same order sent twice under one Idempotency-Key: one order, charged and booked once', async () => {
      const vendor = await v1();
      const user = await c1();
      await book(user, vendor, E1, '07:00');
      const key = randomUUID();
      const first = (
        await place(user, { paymentMethod: 'card' }, key).expect(201)
      ).body as PlacedBody;
      const again = (
        await place(user, { paymentMethod: 'card' }, key).expect(201)
      ).body as PlacedBody;
      expect(again).toEqual(first);
      expect(await prisma.order.count({ where: { userId: user.userId } })).toBe(
        1,
      );
      expect(
        await prisma.payment.count({ where: { orderId: first.order.id } }),
      ).toBe(1);
      expect(await bookedRaw(vendor, E1, '07:00')).toBe(1);
    });

    it('ADH-25 a cancellation frees the place in that slot only: W2 refunded 333 000 to the wallet', async () => {
      const { vendor, user, order } = await fillV1Morning();
      const other = await v2();
      await w1(await customer('adh-25-pm'), vendor, E1, '13:00');
      await w1(await customer('adh-25-v2'), other, E1, '07:00');

      const res = await customerCancel(user, order.id, 'wallet').expect(200);
      expect(res.body).toMatchObject({
        status: 'cancelled',
        refunds: [
          {
            amountHalalas: 333_000,
            destination: 'wallet',
            status: 'succeeded',
          },
        ],
      });
      expect(await walletOf(user)).toBe(400_000);
      expect(await remaining(vendor, E1, '07:00')).toBe(2);
      expect(await remaining(vendor, E1, '13:00')).toBe(1);
      expect(await remaining(other, E1, '07:00')).toBe(1);
      const next = await c2();
      await add(next, adhaLine(vendor)).expect(200);
      await choose(next, E1, '07:00', 'delivery');
    });

    it('ADH-26 an unpaid order expires after the payment window and frees the place', async () => {
      const vendor = await v1();
      await w1(await customer('adh-26-first'), vendor, E2, '08:00');
      const late = await c2();
      await add(late, adhaLine(vendor)).expect(200);
      await choose(late, E2, '08:00', 'delivery');
      const user = await c1();
      const held = await unpaid(user, vendor, E2, '08:00');

      clock.set(new Date(DEFAULT.getTime() + PAYMENT_WINDOW_MS + 1_000));
      const placed = (await place(late).expect(201)).body as PlacedBody;
      expect(placed.order.totalHalalas).toBe(167_500);

      const expired = await orderOf(user, held.order.id);
      expect(expired.status).toBe('cancelled');
      expect(expired.history.at(-1)).toMatchObject({
        from: 'pending_payment',
        to: 'cancelled',
        actorType: 'system',
      });
      expect(
        await prisma.paymentLedgerEntry.count({
          where: { payment: { orderId: held.order.id }, kind: 'capture' },
        }),
      ).toBe(0);
      expect(await bookedRaw(vendor, E2, '08:00')).toBe(2);
    });

    it('ADH-27 a quantity larger than the place left: DAY_FULL with remaining 1, nothing taken', async () => {
      const vendor = await v1();
      await w1(await customer('adh-27-first'), vendor, E1, '13:00');
      const user = await c2();
      await add(user, adhaLine(vendor, 2)).expect(200);
      const full = await choose(user, E1, '13:00', 'delivery', 409);
      expect(full.body).toMatchObject({
        code: 'DAY_FULL',
        details: { slotId: slotId(E1, '13:00'), remaining: 1 },
      });

      const placer = await customer('adh-27-placer');
      const cart = (await add(placer, adhaLine(vendor)).expect(200))
        .body as CartBody;
      await choose(placer, E1, '13:00', 'delivery');
      await w.catalog.http
        .patch(`/v1/customer/cart/items/${cart.lines[0]?.id}`)
        .set(...bearer(placer))
        .send({ quantity: 2 })
        .expect(200);
      const refused = await place(placer).expect(409);
      expect(refused.body).toMatchObject({
        code: 'DAY_FULL',
        details: { slotId: slotId(E1, '13:00'), remaining: 1 },
      });
      expect(await bookedRaw(vendor, E1, '13:00')).toBe(1);
      expect(
        await prisma.order.count({ where: { userId: placer.userId } }),
      ).toBe(0);
    });

    it('ADH-28 season capacity is separate from regular capacity: a regular order on E1 books only the day row', async () => {
      const vendor = await v1();
      await w2(await c1(), vendor, E1, '07:00');
      await w2(await customer('adh-28-pm'), vendor, E1, '13:00');
      expect(await remaining(vendor, E1, '13:00')).toBe(0);

      const user = await c2();
      await add(user, await regLine(await pReg())).expect(200);
      await fulfil(user, {
        method: 'delivery',
        addressId: await addressOf(user),
        date: E1,
      }).expect(200);
      const placed = (await place(user, { paymentMethod: 'cod' }).expect(201))
        .body as PlacedBody;
      expect(placed.order).toMatchObject({
        subtotalHalalas: REGULAR_PRICE,
        totalHalalas: REGULAR_PRICE + DELIVERY_FEE,
        adha: null,
      });
      const rows = await prisma.dayCapacity.findMany({
        where: { vendorId: vendor.vendorId },
        select: { date: true, ordersBooked: true, carcassesBooked: true },
      });
      expect(rows).toEqual([
        {
          date: new Date(`${E1}T00:00:00.000Z`),
          ordersBooked: 1,
          carcassesBooked: 0,
        },
      ]);
    });

    it('ADH-29 admin board matches: 3 of 4 at 75% available, then 4 of 4 full; V1 alone 2 of 2; cancelled and expired not counted', async () => {
      const { vendor } = await fillV1Morning();
      const other = await v2();
      await w1(await c2(), other, E1, '07:00');
      // Neither a cancelled nor an expired order counts.
      const cancelled = await customer('adh-29-cancelled');
      const gone = await unpaid(cancelled, vendor, E1, '13:00');
      await customerCancel(cancelled, gone.order.id).expect(200);
      await unpaid(await customer('adh-29-expired'), other, E1, '13:00');
      clock.set(new Date(DEFAULT.getTime() + PAYMENT_WINDOW_MS + 1_000));

      const all = (await board(adminO).expect(200)).body as BoardBody;
      expect(all.vendorCount).toBe(2);
      expect(boardSlot(all, E1, '07:00')).toMatchObject({
        booked: 3,
        capacity: 4,
        percent: 75,
        status: 'available',
        byMeatType: [
          { meatTypeId: meatType.id, name: meatType.name, count: 3 },
        ],
      });
      expect(boardSlot(all, E1, '13:00')).toMatchObject({ booked: 0 });

      await w1(await customer('adh-29-fourth'), other, E1, '07:00');
      const full = (await board(adminO).expect(200)).body as BoardBody;
      expect(boardSlot(full, E1, '07:00')).toMatchObject({
        booked: 4,
        capacity: 4,
        percent: 100,
        status: 'full',
      });
      const one = (await board(adminO, vendor.vendorId).expect(200))
        .body as BoardBody;
      expect(one.vendorCount).toBe(1);
      expect(boardSlot(one, E1, '07:00')).toMatchObject({
        booked: 2,
        capacity: 2,
        percent: 100,
        status: 'full',
        byMeatType: [{ meatTypeId: meatType.id, count: 2 }],
      });
    });
  });

  // ============================================== isolated cart (FR-ADH-04, §4.2)

  describe('isolated cart', () => {
    it('ADH-30 Adha into a regular cart: 409 ADHA_CART_ISOLATED in AR and EN, the cart byte-for-byte unchanged', async () => {
      const vendor = await v1();
      const user = await c1();
      await add(user, await regLine(await pReg())).expect(200);
      await fulfil(user, {
        method: 'delivery',
        addressId: await addressOf(user),
        date: '2027-05-11',
      }).expect(200);
      const before = (
        await w.catalog.http
          .get('/v1/customer/cart')
          .set(...bearer(user))
          .expect(200)
      ).text;
      expect((JSON.parse(before) as CartBody).totalHalalas).toBe(
        REGULAR_PRICE + DELIVERY_FEE,
      );

      for (const [lang, message] of [
        ['ar', 'الأضحية لازم تكون في سلة لحالها، فرّغ السلة عشان تكمل'],
        [
          'en',
          'An Adha order needs its own cart. Empty your cart to continue.',
        ],
      ] as const) {
        const refused = await add(user, adhaLine(vendor))
          .set('Accept-Language', lang)
          .expect(409);
        expect(refused.body).toMatchObject({
          code: 'ADHA_CART_ISOLATED',
          message,
          details: { cartOrderType: 'ready_meat', productOrderType: 'adha' },
        });
      }
      const after = (
        await w.catalog.http
          .get('/v1/customer/cart')
          .set(...bearer(user))
          .expect(200)
      ).text;
      expect(after).toBe(before);
    });

    it('ADH-31 regular into an Adha cart: 409 ADHA_CART_ISOLATED, the cart stays 165 000', async () => {
      const vendor = await v1();
      const user = await customer('adh-31');
      await add(user, adhaLine(vendor)).expect(200);
      const before = await cartOf(user);
      expect(before.totalHalalas).toBe(PRICE);
      const refused = await add(user, await regLine(await pReg())).expect(409);
      expect(refused.body).toMatchObject({
        code: 'ADHA_CART_ISOLATED',
        details: { cartOrderType: 'adha', productOrderType: 'ready_meat' },
      });
      expect(await cartOf(user)).toEqual(before);
    });

    it('ADH-32 with replaceCart: the cart holds only P-ADH-1, its fulfilment cleared', async () => {
      const vendor = await v1();
      const user = await customer('adh-32');
      await add(user, await regLine(await pReg())).expect(200);
      await fulfil(user, { method: 'pickup', date: '2027-05-11' }).expect(200);
      const replaced = (
        await add(
          user,
          adhaLine(vendor, 1, quarters, { replaceCart: true }),
        ).expect(200)
      ).body as CartBody;
      expect(replaced).toMatchObject({
        orderType: 'adha',
        fulfilment: null,
        totalHalalas: PRICE,
      });
      expect(replaced.lines.map((line) => line.productId)).toEqual([
        vendor.productId,
      ]);
      expect(await cartOf(user)).toEqual(replaced);
    });

    it('ADH-33 Adha from another vendor: 409 CART_VENDOR_MISMATCH', async () => {
      const vendor = await v1();
      const other = await v2();
      const user = await customer('adh-33');
      await add(user, adhaLine(vendor)).expect(200);
      const refused = await add(user, adhaLine(other)).expect(409);
      expect(codeOf(refused.body)).toBe('CART_VENDOR_MISMATCH');
      expect((await cartOf(user)).totalHalalas).toBe(PRICE);
    });

    it('ADH-34 regular of another vendor into an Adha cart: ADHA_CART_ISOLATED before CART_VENDOR_MISMATCH', async () => {
      const vendor = await v1();
      const user = await customer('adh-34');
      await add(user, adhaLine(vendor)).expect(200);
      const before = await cartOf(user);
      const refused = await add(user, await regLine(await pRegV2())).expect(
        409,
      );
      expect(codeOf(refused.body)).toBe('ADHA_CART_ISOLATED');
      expect(await cartOf(user)).toEqual(before);
    });

    it('ADH-35 guest merge mixing types: never refused, the guest Adha cart replaces the account cart', async () => {
      const vendor = await v1();
      const user = await customer('adh-35');
      await add(user, await regLine(await pReg())).expect(200);
      const res = await w.catalog.http
        .post('/v1/customer/cart/merge')
        .set(...bearer(user))
        .send({ mergeId: randomUUID(), items: [adhaLine(vendor)] })
        .expect(200);
      const body = res.body as {
        cart: CartBody;
        replacedPreviousCart: boolean;
      };
      expect(body.replacedPreviousCart).toBe(true);
      expect(body.cart).toMatchObject({
        orderType: 'adha',
        totalHalalas: PRICE,
      });
      expect(body.cart.lines.map((line) => line.productId)).toEqual([
        vendor.productId,
      ]);
    });

    it('ADH-36 PATCH quantity in an Adha cart: 3 sheep 495 000; placing 3 on a cap-2 slot is DAY_FULL', async () => {
      const vendor = await v1();
      const user = await customer('adh-36');
      const cart = (await add(user, adhaLine(vendor)).expect(200))
        .body as CartBody;
      await choose(user, E1, '07:00', 'delivery');
      const patched = (
        await w.catalog.http
          .patch(`/v1/customer/cart/items/${cart.lines[0]?.id}`)
          .set(...bearer(user))
          .send({ quantity: 3 })
          .expect(200)
      ).body as CartBody;
      expect(patched.subtotalHalalas).toBe(495_000);
      const refused = await place(user).expect(409);
      expect(refused.body).toMatchObject({
        code: 'DAY_FULL',
        details: { slotId: slotId(E1, '07:00'), remaining: 2 },
      });
      expect(await bookedRaw(vendor, E1, '07:00')).toBe(0);
    });
  });

  // ======================================== no cash; wallet and points (§4.5)

  describe('no cash; wallet and points', () => {
    it('ADH-40 COD not offered: mada, card, wallet (400 000 ≥ 167 500); no cod', async () => {
      const vendor = await v1();
      const user = await c1();
      await book(user, vendor, E1, '07:00');
      const methods = await paymentMethods(user);
      expect(methods.totalHalalas).toBe(167_500);
      expect(methodsOf(methods).sort()).toEqual(['card', 'mada', 'wallet']);
      expect(
        methods.items.find((item) => item.method === 'wallet'),
      ).toMatchObject({ isAvailable: true });
      expect(methods.walletBalanceHalalas).toBe(400_000);
    });

    it('ADH-41 COD forced: 422 PAYMENT_METHOD_NOT_AVAILABLE, no order, no capacity', async () => {
      const vendor = await v1();
      const user = await c1();
      await book(user, vendor, E1, '07:00');
      const refused = await place(user, { paymentMethod: 'cod' }).expect(422);
      expect(refused.body).toMatchObject({
        code: 'PAYMENT_METHOD_NOT_AVAILABLE',
        details: { method: 'cod' },
      });
      expect(await prisma.order.count({ where: { userId: user.userId } })).toBe(
        0,
      );
      expect(await bookedRaw(vendor, E1, '07:00')).toBe(0);
    });

    it('ADH-42 admin tries to allow COD for adha: 400 adhaNeverCod, settings unchanged, COD still refused', async () => {
      const vendor = await v1();
      const user = await c1();
      await book(user, vendor, E1, '07:00');
      const before = await prisma.operationsSettings.findUniqueOrThrow({
        where: { singleton: true },
      });
      const refused = await w.catalog.http
        .patch('/v1/admin/settings/operations')
        .set(...bearer(admin))
        .send({
          cod: {
            enabled: true,
            maxOrderHalalas: null,
            allowedOrderTypes: [...SEED_COD_TYPES, 'adha'],
            confirmation: 'review',
          },
        })
        .expect(400);
      expect(refused.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [
          {
            field: 'cod.allowedOrderTypes',
            constraints: expect.arrayContaining(['adhaNeverCod']) as string[],
          },
        ],
      });
      const after = await prisma.operationsSettings.findUniqueOrThrow({
        where: { singleton: true },
      });
      expect({ ...after, updatedAt: null }).toEqual({
        ...before,
        updatedAt: null,
      });
      expect(methodsOf(await paymentMethods(user))).not.toContain('cod');
      const cod = await place(user, { paymentMethod: 'cod' }).expect(422);
      expect(codeOf(cod.body)).toBe('PAYMENT_METHOD_NOT_AVAILABLE');
    });

    it('ADH-43 card, W1: 167 500 with VAT 21 848, confirmed on the webhook; a replay pays nothing more', async () => {
      const vendor = await v1();
      const user = await c1();
      await book(user, vendor, E1, '07:00');
      const placed = (await place(user).expect(201)).body as PlacedBody;
      expect(placed.order).toMatchObject({
        status: 'pending_payment',
        subtotalHalalas: PRICE,
        deliveryFeeHalalas: DELIVERY_FEE,
        totalHalalas: 167_500,
        vatHalalas: 21_848,
      });
      expect(placed.payment?.amountHalalas).toBe(167_500);
      const replay = await capture(placed.payment!.id);
      await replay();
      expect((await orderOf(user, placed.order.id)).status).toBe('confirmed');
      const ledger = await prisma.paymentLedgerEntry.findMany({
        where: { payment: { orderId: placed.order.id } },
        select: { kind: true, amountHalalas: true },
      });
      expect(
        ledger.map((row) => [row.kind, Number(row.amountHalalas)]),
      ).toEqual([['capture', 167_500]]);
      expect(
        await prisma.payment.count({ where: { orderId: placed.order.id } }),
      ).toBe(1);
    });

    it('ADH-44 wallet whole, W2: 400 000 → 67 000, total 333 000 with VAT 43 435, new → confirmed at once', async () => {
      const vendor = await v1();
      const user = await c1();
      const order = await w2(user, vendor);
      expect(order).toMatchObject({
        subtotalHalalas: 333_000,
        deliveryFeeHalalas: 0,
        totalHalalas: 333_000,
        vatHalalas: 43_435,
        status: 'confirmed',
      });
      expect(order.history.map(({ from, to }) => [from, to])).toEqual([
        [null, 'new'],
        ['new', 'confirmed'],
      ]);
      expect(await walletOf(user)).toBe(67_000);
    });

    it('ADH-45 points + wallet part + card, W3: 157 500 with VAT 20 543; points 20 000 → 10 000, card 107 500', async () => {
      const vendor = await v1();
      const user = await c1();
      await book(user, vendor, E1, '07:00');
      const placed = (
        await place(user, {
          paymentMethod: 'card',
          pointsToRedeem: 10_000,
          walletAmountHalalas: 50_000,
        }).expect(201)
      ).body as PlacedBody;
      expect(placed.order).toMatchObject({
        status: 'pending_payment',
        subtotalHalalas: PRICE,
        pointsDiscountHalalas: 10_000,
        deliveryFeeHalalas: DELIVERY_FEE,
        totalHalalas: 157_500,
        vatHalalas: 20_543,
      });
      expect(placed.payment?.amountHalalas).toBe(107_500);
      await capture(placed.payment!.id);
      expect((await orderOf(user, placed.order.id)).status).toBe('confirmed');
      expect(await pointsOf(user)).toBe(10_000);
      expect(await walletOf(user)).toBe(350_000);
    });

    it('ADH-46 wallet short: listed unavailable (INSUFFICIENT_BALANCE), placing WALLET_INSUFFICIENT', async () => {
      const vendor = await v1();
      const user = await customer('adh-46');
      await credit(user, 100_000);
      await book(user, vendor, E1, '07:00');
      const methods = await paymentMethods(user);
      expect(methods.items.find((item) => item.method === 'wallet')).toEqual({
        method: 'wallet',
        isAvailable: false,
        reason: 'INSUFFICIENT_BALANCE',
      });
      expect(methodsOf(methods)).not.toContain('cod');
      const refused = await place(user, { paymentMethod: 'wallet' }).expect(
        409,
      );
      expect(codeOf(refused.body)).toBe('WALLET_INSUFFICIENT');
      expect(await walletOf(user)).toBe(100_000);
      expect(await bookedRaw(vendor, E1, '07:00')).toBe(0);
    });

    it('ADH-47 the handed-over sales: V1 ledger W1 129 130, W2 260 608 (collected), W3 129 130; the timeline lists the payment once', async () => {
      await setFlag('finance', true);
      const vendor = await v1();
      const order = await w1(await customer('adh-47-w1'), vendor);
      const delivered = [
        'preparing',
        'ready',
        'picked_up',
        'out_for_delivery',
        'delivered',
      ];
      await moveTo(vendor.owner, order.id, ...delivered);
      const pickedUp = await w2(await c2(), vendor, E1, '13:00');
      await moveTo(
        vendor.owner,
        pickedUp.id,
        'preparing',
        'ready',
        'collected',
      );
      // W3: points and a wallet part; Jazlah bears the points, so the sale is W1's.
      const user = await c1();
      await book(user, vendor, E3, '08:00');
      const placed = (
        await place(user, {
          paymentMethod: 'card',
          pointsToRedeem: 10_000,
          walletAmountHalalas: 50_000,
        }).expect(201)
      ).body as PlacedBody;
      await capture(placed.payment!.id);
      await moveTo(vendor.owner, placed.order.id, ...delivered);
      const orderIds = [order.id, pickedUp.id, placed.order.id];
      await runFinanceFeed(orderIds);
      await runFinanceFeed(orderIds);

      const entries = (
        (
          await w.catalog.http
            .get('/v1/vendor/earnings/entries')
            .set(...bearer(vendor.owner))
            .expect(200)
        ).body as {
          items: {
            kind: string;
            orderId: string | null;
            salesHalalas: number;
            commissionHalalas: number;
            netHalalas: number;
          }[];
        }
      ).items;
      const sale = (
        salesHalalas: number,
        commissionHalalas: number,
        netHalalas: number,
      ) => ({ kind: 'sale', salesHalalas, commissionHalalas, netHalalas });
      expect(
        entries.map(
          ({ kind, orderId, salesHalalas, commissionHalalas, netHalalas }) => ({
            orderId,
            entry: { kind, salesHalalas, commissionHalalas, netHalalas },
          }),
        ),
      ).toEqual(
        expect.arrayContaining([
          { orderId: order.id, entry: sale(143_478, -14_348, 129_130) },
          { orderId: pickedUp.id, entry: sale(289_565, -28_957, 260_608) },
          { orderId: placed.order.id, entry: sale(143_478, -14_348, 129_130) },
        ]),
      );
      expect(entries).toHaveLength(3);
      const detail = await adminOrder(order.id);
      expect(detail.status).toBe('delivered');
      expect(
        detail.timeline
          .filter(({ kind }) => kind === 'payment_captured')
          .map(({ amountHalalas }) => amountHalalas),
      ).toEqual([167_500]);
    });
  });

  // ============================== cancellation and refund per stage (§4.6)

  describe('cancellation and refund per stage', () => {
    it('ADH-50 unpaid: the customer cancels pending_payment, nothing refunded, the place freed', async () => {
      const vendor = await v1();
      const user = await c1();
      const held = await unpaid(user, vendor);
      expect(await bookedRaw(vendor, E1, '07:00')).toBe(1);
      const res = await customerCancel(user, held.order.id).expect(200);
      expect(res.body).toMatchObject({ status: 'cancelled', refunds: [] });
      expect(await bookedRaw(vendor, E1, '07:00')).toBe(0);
      expect(await walletOf(user)).toBe(400_000);
    });

    it('ADH-51 paid, within the window: quote 155 000 + 2 500 = 157 500; card 107 500, wallet 50 000, points 10 000 once', async () => {
      const vendor = await v1();
      const user = await c1();
      await book(user, vendor, E1, '07:00');
      const placed = (
        await place(user, {
          paymentMethod: 'card',
          pointsToRedeem: 10_000,
          walletAmountHalalas: 50_000,
        }).expect(201)
      ).body as PlacedBody;
      await capture(placed.payment!.id);
      clock.set(new Date('2027-05-12T06:00:00.000Z'));

      const quoted = await quote(user, placed.order.id).expect(200);
      expect(quoted.body).toMatchObject({
        itemsHalalas: 155_000,
        deliveryFeeHalalas: DELIVERY_FEE,
        cancellationFeeHalalas: 0,
        refundHalalas: 157_500,
      });
      const res = await customerCancel(user, placed.order.id, 'card').expect(
        200,
      );
      const refunds = (res.body as OrderBody).refunds;
      expect(
        refunds
          .map((refund) => [refund.destination, refund.amountHalalas])
          .sort(),
      ).toEqual([
        ['original', 107_500],
        ['wallet', 50_000],
      ]);
      expect(
        refunds.reduce((sum, refund) => sum + refund.amountHalalas, 0),
      ).toBe(157_500);
      expect((res.body as OrderBody).status).toBe('cancelled');
      expect(await bookedRaw(vendor, E1, '07:00')).toBe(0);
      await app.get(SendCardRefundsUseCase).execute(50);
      const sent = await orderOf(user, placed.order.id);
      expect(
        sent.refunds
          .map((refund) => [
            refund.destination,
            refund.amountHalalas,
            refund.status,
          ])
          .sort(),
      ).toEqual([
        ['original', 107_500, 'succeeded'],
        ['wallet', 50_000, 'succeeded'],
      ]);
      expect(
        fake.calls.filter(
          (call) =>
            call.operation === 'refund' &&
            call.paymentId === placed.payment?.id,
        ),
      ).toHaveLength(1);
      expect(await walletOf(user)).toBe(400_000);
      await runPointsFeed([placed.order.id]);
      await runPointsFeed([placed.order.id]);
      expect(await pointsOf(user)).toBe(20_000);
    });

    it('ADH-52 paid, past cancelUntil: 04:00:00Z still quoted, 04:00:01Z ADHA_CANCEL_WINDOW_CLOSED, still confirmed', async () => {
      const vendor = await v1();
      const user = await c1();
      const order = await w1(user, vendor);
      expect(order.adha?.cancelUntil).toBe(E1_AM_CANCEL_UNTIL);

      clock.set(new Date(E1_AM_CANCEL_UNTIL));
      await quote(user, order.id).expect(200);
      expect((await orderOf(user, order.id)).canCancel).toBe(true);

      clock.set(new Date(Date.parse(E1_AM_CANCEL_UNTIL) + 1_000));
      for (const res of [
        await quote(user, order.id).expect(409),
        await customerCancel(user, order.id).expect(409),
      ])
        expect(res.body).toMatchObject({
          code: 'ADHA_CANCEL_WINDOW_CLOSED',
          details: { cancelUntil: E1_AM_CANCEL_UNTIL },
        });
      expect(await orderOf(user, order.id)).toMatchObject({
        status: 'confirmed',
        canCancel: false,
        adha: { cancelUntil: E1_AM_CANCEL_UNTIL },
      });
    });

    it('ADH-53 preparing (slaughter started): the customer gets CANCEL_NOT_ALLOWED', async () => {
      const vendor = await v1();
      const user = await c1();
      const order = await w1(user, vendor);
      await moveTo(vendor.owner, order.id, 'preparing');
      const refused = await customerCancel(user, order.id).expect(409);
      expect(codeOf(refused.body)).toBe('CANCEL_NOT_ALLOWED');
      expect((await orderOf(user, order.id)).status).toBe('preparing');
    });

    it('ADH-54 admin cancels after preparing: 100 000 to the card keeps 67 500 refundable; 167 501 refused; left out refunds all; the place stays booked', async () => {
      const vendor = await v1();
      const ready = async (label: string, date: string, start: string) => {
        const order = await w1(await customer(label), vendor, date, start);
        await moveTo(vendor.owner, order.id, 'preparing', 'ready');
        return order;
      };
      const partial = await ready('adh-54-partial', E1, '07:00');
      const tooMuch = await ready('adh-54-too-much', E1, '13:00');
      const whole = await ready('adh-54-whole', E3, '08:00');

      const res = await adminCancel(partial.id, {
        refundHalalas: 100_000,
      }).expect(200);
      expect(res.body).toMatchObject({ status: 'cancelled' });
      const detail = await adminOrder(partial.id);
      expect(detail.refunds).toEqual([
        expect.objectContaining({
          amountHalalas: 100_000,
          destination: 'original',
        }),
      ]);
      expect(detail.refundableHalalas).toBe(67_500);
      expect(
        detail.timeline
          .filter(
            ({ kind }) =>
              kind === 'payment_captured' || kind === 'refund_created',
          )
          .map(({ kind, amountHalalas }) => [kind, amountHalalas]),
      ).toEqual(
        expect.arrayContaining([
          ['payment_captured', 167_500],
          ['refund_created', 100_000],
        ]),
      );
      expect(
        detail.timeline.filter(({ kind }) =>
          ['payment_captured', 'refund_created'].includes(kind),
        ),
      ).toHaveLength(2);

      const refused = await adminCancel(tooMuch.id, {
        refundHalalas: 167_501,
      }).expect(422);
      expect(codeOf(refused.body)).toBe('REFUND_EXCEEDS_PAID');
      expect((await adminOrder(tooMuch.id)).status).toBe('ready');

      await adminCancel(whole.id).expect(200);
      expect((await adminOrder(whole.id)).refunds).toEqual([
        expect.objectContaining({ amountHalalas: 167_500 }),
      ]);

      expect(await bookedRaw(vendor, E1, '07:00')).toBe(1);
      expect(await bookedRaw(vendor, E3, '08:00')).toBe(1);
    });

    it('ADH-55 the vendor cannot cancel a paid Adha order: ORDER_TRANSITION_NOT_ALLOWED', async () => {
      const vendor = await v1();
      const order = await w1(await c1(), vendor);
      const refused = await transition(
        vendor.owner,
        order.id,
        'cancelled',
      ).expect(409);
      expect(codeOf(refused.body)).toBe('ORDER_TRANSITION_NOT_ALLOWED');
      expect((await adminOrder(order.id)).status).toBe('confirmed');
    });

    it('ADH-56 admin reschedules an Adha delivery: slot required, moved atomically, same slot, full slot, not a season day', async () => {
      const vendor = await v1();
      const order = await w1(await c1(), vendor);
      await moveTo(vendor.owner, order.id, 'preparing', 'ready');
      await w1(await customer('adh-56-e3-a'), vendor, E3, '08:00');
      await w1(await customer('adh-56-e3-b'), vendor, E3, '08:00');
      const reschedule = (body: object) =>
        w.catalog.http
          .post(`/v1/admin/orders/${order.id}/reschedule`)
          .set(...bearer(admin))
          .send(body);

      const missing = await reschedule({ date: E2 }).expect(422);
      expect(codeOf(missing.body)).toBe('ADHA_SLOT_REQUIRED');
      const same = await reschedule({
        date: E1,
        slotId: slotId(E1, '07:00'),
      }).expect(409);
      expect(codeOf(same.body)).toBe('RESCHEDULE_SAME_DAY');
      const full = await reschedule({
        date: E3,
        slotId: slotId(E3, '08:00'),
      }).expect(409);
      expect(codeOf(full.body)).toBe('DAY_FULL');
      const notSeason = await reschedule({
        date: '2027-05-20',
        slotId: slotId(E2, '08:00'),
      }).expect(409);
      expect(notSeason.body).toMatchObject({
        code: 'DAY_NOT_AVAILABLE',
        details: { reason: 'NOT_SEASON_DAY' },
      });

      await reschedule({ date: E2, slotId: slotId(E2, '08:00') }).expect(200);
      expect(await bookedRaw(vendor, E1, '07:00')).toBe(0);
      expect(await bookedRaw(vendor, E2, '08:00')).toBe(1);
      expect(await adminOrder(order.id)).toMatchObject({
        fulfilmentDate: E2,
        adha: { slotId: slotId(E2, '08:00') },
      });
    });
  });

  // ======================================================= roles, flag, 1.0

  describe('roles, flag, 1.0 compat', () => {
    it('ADH-60 wrong roles on the admin season: other audiences FORBIDDEN, staff without the area PERMISSION_DENIED', async () => {
      const vendor = await v1();
      const user = await customer('adh-60');
      for (const caller of [user, vendor.owner])
        for (const res of [
          await getSeason(caller),
          await putSeason(seasonBody(), caller),
        ]) {
          expect(res.status).toBe(403);
          expect(codeOf(res.body)).toBe('FORBIDDEN');
        }
      const put = await putSeason(seasonBody(), adminO).expect(403);
      expect(put.body).toMatchObject({
        code: 'PERMISSION_DENIED',
        details: { permission: 'settings' },
      });
      for (const res of [
        await board(adminS),
        await w.catalog.http
          .get(`/v1/admin/adha-season/days/${E1}/export`)
          .set(...bearer(adminS)),
      ]) {
        expect(res.status).toBe(403);
        expect(res.body).toMatchObject({
          code: 'PERMISSION_DENIED',
          details: { permission: 'orders' },
        });
      }
    });

    it('ADH-61 deactivated users: a blocked customer with an Adha cart gets ACCOUNT_DISABLED on placing', async () => {
      const vendor = await v1();
      const user = await customer('adh-61');
      await book(user, vendor, E1, '07:00');
      await w.catalog.http
        .post(`/v1/admin/customers/${user.userId}/block`)
        .set(...bearer(admin))
        .send({ reason: 'إساءة استخدام' })
        .expect(200);
      const placed = await place(user).expect(403);
      expect(codeOf(placed.body)).toBe('ACCOUNT_DISABLED');
      expect(await bookedRaw(vendor, E1, '07:00')).toBe(0);
    });

    // Manager decision (#136): the admin path is staff deactivation; it signs the member out.
    it('ADH-61 deactivated users: a deactivated staff member (PATCH /admin/staff isActive false) gets UNAUTHORIZED on the season PUT', async () => {
      const leaving = await member(['settings']);
      await putSeason(seasonBody(), leaving).expect(200);
      await w.catalog.http
        .patch(`/v1/admin/staff/${leaving.userId}`)
        .set(...bearer(admin))
        .send({ isActive: false })
        .expect(200);
      const res = await putSeason(seasonBody(), leaving);
      expect({ status: res.status, code: codeOf(res.body) }).toEqual({
        status: 401,
        code: 'UNAUTHORIZED',
      });
    });

    it('ADH-62 another vendor’s data: V2 gets NOT_FOUND on W1 and FORBIDDEN on the admin export', async () => {
      const vendor = await v1();
      const other = await v2();
      const order = await w1(await c1(), vendor);
      const read = await w.catalog.http
        .get(`/v1/vendor/orders/${order.id}`)
        .set(...bearer(other.owner))
        .expect(404);
      expect(codeOf(read.body)).toBe('NOT_FOUND');
      const moved = await transition(other.owner, order.id, 'preparing').expect(
        404,
      );
      expect(codeOf(moved.body)).toBe('NOT_FOUND');
      const exported = await w.catalog.http
        .get(`/v1/admin/adha-season/days/${E1}/export`)
        .set(...bearer(other.owner))
        .expect(403);
      expect(codeOf(exported.body)).toBe('FORBIDDEN');
      expect((await adminOrder(order.id)).status).toBe('confirmed');
    });

    it('ADH-63 vendor’s view and the slaughter list: both orders on E1; the export sorted by slot, cancelled and expired left out', async () => {
      const vendor = await v1();
      const first = await w1(await c1(), vendor, E1, '07:00');
      const second = await w2(await c2(), vendor, E1, '13:00');
      const cancelled = await customer('adh-63-cancelled');
      const gone = await unpaid(cancelled, vendor, E1, '07:00');
      await customerCancel(cancelled, gone.order.id).expect(200);
      await unpaid(await customer('adh-63-expired'), vendor, E1, '07:00');
      clock.set(new Date(DEFAULT.getTime() + PAYMENT_WINDOW_MS + 1_000));

      const list = (
        await w.catalog.http
          .get('/v1/vendor/orders')
          .query({ fulfilmentDate: E1 })
          .set(...bearer(vendor.owner))
          .expect(200)
      ).body as { items: { id: string; orderType: string }[] };
      for (const order of [first, second])
        expect(list.items).toContainEqual(
          expect.objectContaining({ id: order.id, orderType: 'adha' }),
        );
      for (const [order, window, cut] of [
        [first, { start: '07:00', end: '11:00' }, quarters],
        [second, { start: '13:00', end: '17:00' }, fridge],
      ] as const) {
        const detail = (
          await w.catalog.http
            .get(`/v1/vendor/orders/${order.id}`)
            .set(...bearer(vendor.owner))
            .expect(200)
        ).body as OrderBody;
        expect(detail).toMatchObject({ fulfilmentDate: E1, window });
        expect(detail.items[0]?.cutting?.name.en).toBe(
          cut === quarters ? `Quarters ${tag}` : `Fridge cut ${tag}`,
        );
      }

      const exported = (
        await w.catalog.http
          .get(`/v1/admin/adha-season/days/${E1}/export`)
          .query({ vendorId: vendor.vendorId, lang: 'ar' })
          .set(...bearer(adminO))
          .expect(200)
      ).body as { fileName: string; content: string };
      expect(Object.keys(exported).sort()).toEqual(['content', 'fileName']);
      expect(exported.fileName).toBe(
        `jazlah-adha-${E1}-${vendor.vendorId.slice(0, 8)}.csv`,
      );
      const rows = csvRows(exported.content);
      expect(rows[0]).toEqual([
        'رقم الطلب',
        'العميل',
        'الجوال',
        'المنتج',
        'الحجم',
        'الكمية',
        'التقطيع',
        'الطريقة',
        'الفترة',
        'العنوان',
        'ملاحظات',
        'حالة الدفع',
      ]);
      const col = (name: string) => (rows[0] ?? []).indexOf(name);
      expect(
        rows
          .slice(1)
          .map((row) => [
            row[0],
            row[col('الفترة')],
            row[col('التقطيع')],
            row[col('الكمية')],
          ]),
      ).toEqual([
        [first.number, '07:00–11:00', `أرباع ${tag}`, '1'],
        [second.number, '13:00–17:00', `تفصيل ثلاجة ${tag}`, '2'],
      ]);
      const notSeason = await w.catalog.http
        .get('/v1/admin/adha-season/days/2027-05-20/export')
        .set(...bearer(adminO))
        .expect(404);
      expect(codeOf(notSeason.body)).toBe('NOT_FOUND');
    });

    it('ADH-64 flag adha off: FEATURE_DISABLED routes, products hidden, the cart blocked, no order', async () => {
      const vendor = await v1();
      const user = await c1();
      await book(user, vendor, E1, '07:00');
      const image = await w.catalog.image(vendor.owner, 'vendor');
      await setFlag('adha', false);

      for (const res of [
        await getSeason(),
        await publicSeason(),
        await vendorDays(vendor),
        await board(admin),
        await w.catalog.http
          .get(`/v1/admin/adha-season/days/${E1}/export`)
          .set(...bearer(admin)),
      ]) {
        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({
          code: 'FEATURE_DISABLED',
          details: { feature: 'adha' },
        });
      }
      expect(await publicIds({ vendorId: vendor.vendorId })).not.toContain(
        vendor.productId,
      );
      expect(await publicIds({ q: 'نعيمي' })).not.toContain(vendor.productId);
      const detail = await w.catalog.http
        .get(`/v1/public/products/${vendor.productId}`)
        .expect(404);
      expect(codeOf(detail.body)).toBe('NOT_FOUND');
      const late = await customer('adh-64-late');
      expect(codeOf((await add(late, adhaLine(vendor)).expect(409)).body)).toBe(
        'PRODUCT_UNAVAILABLE',
      );
      const created = await w.catalog.http
        .post('/v1/vendor/products')
        .set(...bearer(vendor.owner))
        .send({ ...adhaBody(), imageMediaIds: [image] })
        .expect(404);
      expect(created.body).toMatchObject({
        code: 'FEATURE_DISABLED',
        details: { feature: 'adha' },
      });
      const cart = await cartOf(user);
      expect(cart.lines).toEqual([
        expect.objectContaining({ isAvailable: false }),
      ]);
      expect(cart.issues).toEqual([
        expect.objectContaining({ code: 'ITEM_UNAVAILABLE' }),
      ]);
      expect(cart.canCheckout).toBe(false);
      for (const method of ['delivery', 'pickup']) {
        const days = await w.catalog.http
          .get('/v1/customer/checkout/days')
          .query({ method })
          .set(...bearer(user));
        expect({ status: days.status, body: days.body as unknown }).toEqual({
          status: 200,
          body: { items: [] },
        });
      }
      expect(methodsOf(await paymentMethods(user))).not.toContain('cod');
      const placed = await place(user).expect(409);
      expect(codeOf(placed.body)).toBe('ITEM_UNAVAILABLE');
      expect(await prisma.order.count({ where: { userId: user.userId } })).toBe(
        0,
      );
    });

    it('ADH-65 flag back on: the season days are back, carcasses_booked unchanged', async () => {
      const vendor = await v1();
      await w1(await c2(), vendor);
      const user = await customer('adh-65');
      await book(user, vendor, E1, '07:00');
      await setFlag('adha', false);
      // ADH-64's state: the line blocked, no days, placing refused.
      const blocked = await cartOf(user);
      expect(blocked.lines).toEqual([
        expect.objectContaining({ isAvailable: false }),
      ]);
      expect(await checkoutDays(user, 'delivery')).toEqual([]);
      expect(codeOf((await place(user).expect(409)).body)).toBe(
        'ITEM_UNAVAILABLE',
      );
      expect(await bookedRaw(vendor, E1, '07:00')).toBe(1);
      await setFlag('adha', true);
      expect((await cartOf(user)).lines).toEqual([
        expect.objectContaining({ isAvailable: true }),
      ]);
      const delivery = await checkoutDays(user, 'delivery');
      expect(delivery.map((one) => one.date)).toEqual([E1, E2, E3, E4]);
      expect(delivery[0]?.slots?.[0]).toMatchObject({ remaining: 1 });
      expect(await bookedRaw(vendor, E1, '07:00')).toBe(1);
    });

    it('ADH-66 1.0 compat with every flag off: a regular journey answers the 1.0 keys plus only the additive ones, null', async () => {
      // The 1.0 keys are the DTOs' before #131 (git history); the suite has no pre-#131
      // build to diff values against, so the values of the 1.0 keys are checked by row only.
      const keysOf = (body: object) => Object.keys(body).sort();
      const without = (body: object, additive: string[]) =>
        keysOf(body).filter((key) => !additive.includes(key));
      // V1 and its products exist before the flags go off.
      await pReg();
      await prisma.operationsSettings.update({
        where: { singleton: true },
        data: { features: {} },
      });
      const user = await customer('adh-66');
      const listed = await publicIds({ vendorId: (await v1()).vendorId });
      expect(listed).toEqual([await pReg()]);
      await add(user, await regLine(await pReg())).expect(200);
      const days = await checkoutDays(user, 'delivery');
      expect(days.length).toBeGreaterThan(0);
      for (const one of days) {
        expect(without(one, DAY_ADDITIVE)).toEqual(DAY_KEYS_1_0);
        expect(keysOf(one)).toEqual([...DAY_KEYS_1_0, ...DAY_ADDITIVE].sort());
        expect(one).toMatchObject({ label: null, hijriDay: null, slots: null });
        expect([
          null,
          'PAST_CUTOFF',
          'CLOSED',
          'FULL',
          'OUTSIDE_HORIZON',
          'VENDOR_CLOSED',
        ]).toContain(one.reason);
      }
      const cart = (
        await fulfil(user, {
          method: 'delivery',
          addressId: await addressOf(user),
          date: '2027-05-11',
        }).expect(200)
      ).body as CartBody;
      expect(cart).toMatchObject({
        orderType: 'ready_meat',
        subtotalHalalas: REGULAR_PRICE,
        totalHalalas: REGULAR_PRICE + DELIVERY_FEE,
      });
      const fulfilment = cart.fulfilment ?? {};
      expect(without(fulfilment, FULFILMENT_ADDITIVE)).toEqual(
        FULFILMENT_KEYS_1_0,
      );
      expect(keysOf(fulfilment)).toEqual(
        [...FULFILMENT_KEYS_1_0, ...FULFILMENT_ADDITIVE].sort(),
      );
      expect(cart.fulfilment?.slot).toBeNull();
      const methods = await paymentMethods(user);
      expect(methodsOf(methods)).toContain('cod');
      const placed = (await place(user, { paymentMethod: 'cod' }).expect(201))
        .body as PlacedBody;
      expect(placed.order).toMatchObject({
        orderType: 'ready_meat',
        totalHalalas: REGULAR_PRICE + DELIVERY_FEE,
        adha: null,
      });
      expect(without(placed.order, ORDER_ADDITIVE)).toEqual(ORDER_KEYS_1_0);
      expect(keysOf(placed.order)).toEqual(
        [...ORDER_KEYS_1_0, ...ORDER_ADDITIVE].sort(),
      );
      const client = (
        await w.catalog.http.get('/v1/public/settings/client').expect(200)
      ).body as { features: Record<string, boolean> };
      expect(client.features.adha).toBe(false);
    });

    // Plan vs code (reported, #136): without a fulfilment placing stops first at 409
    // FULFILMENT_REQUIRED (place-order.use-case.ts), before the COD check.
    it('ADH-67 1.0 app with the flag on: sees the product, cannot set a day without a slot, cannot pay cash', async () => {
      const vendor = await v1();
      const user = await customer('adh-67');
      expect(await publicIds({ vendorId: vendor.vendorId })).toContain(
        vendor.productId,
      );
      await add(user, adhaLine(vendor)).expect(200);
      const missing = await fulfil(user, {
        method: 'delivery',
        addressId: await addressOf(user),
        date: E1,
      }).expect(422);
      expect(missing.body).toMatchObject({
        code: 'ADHA_SLOT_REQUIRED',
        details: { reason: 'missing' },
      });
      // Manager decision (#136): the COD step comes after a valid fulfilment, so the
      // refusal proven is the COD one itself, not an earlier FULFILMENT_REQUIRED.
      await choose(user, E1, '07:00', 'delivery');
      expect(methodsOf(await paymentMethods(user))).not.toContain('cod');
      const cod = await place(user, { paymentMethod: 'cod' });
      const orders = await prisma.order.count({
        where: { userId: user.userId },
      });
      expect({ status: cod.status, code: codeOf(cod.body), orders }).toEqual({
        status: 422,
        code: 'PAYMENT_METHOD_NOT_AVAILABLE',
        orders: 0,
      });
    });

    it('ADH-68 Sahm Al-Khair during the season: a share bought as before, no cart, no Adha slot touched', async () => {
      await setFlag('charity', true);
      const vendor = await v1();
      const user = await c1();
      await book(user, vendor, E1, '07:00');
      const cartBefore = await cartOf(user);
      const sacrifice = (
        await w.catalog.http
          .post('/v1/admin/charity/sacrifices')
          .set(...bearer(admin))
          .send({
            animal: 'sheep',
            totalShares: 1,
            priceHalalasPerShare: 120_000,
          })
          .expect(201)
      ).body as { id: string };
      w.sacrificeIds.push(sacrifice.id);
      const bookingsBefore = await prisma.adhaSlotBooking.findMany({
        orderBy: { id: 'asc' },
      });

      const bought = await w.catalog.http
        .post('/v1/customer/charity/contributions')
        .set(...bearer(user))
        .set('Idempotency-Key', randomUUID())
        .send({
          sacrificeId: sacrifice.id,
          shares: 1,
          intention: 'on_behalf',
          onBehalfOf: 'والدي رحمه الله',
          paymentMethod: 'wallet',
        })
        .expect(201);
      expect(bought.body).toMatchObject({
        contribution: { shares: 1, amountHalalas: 120_000 },
      });
      expect(await walletOf(user)).toBe(400_000 - 120_000);
      expect(await cartOf(user)).toEqual(cartBefore);
      expect(
        await prisma.adhaSlotBooking.findMany({ orderBy: { id: 'asc' } }),
      ).toEqual(bookingsBefore);
    });
  });
});
