import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type request from 'supertest';
import type { App } from 'supertest/types';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { CLOCK } from '@common/time/clock.port';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { PrismaService } from '@infra/database/prisma.service';
import type { Prisma } from '@infra/database/generated/prisma/client';
import {
  FAKE_PAYMENT_SESSIONS,
  FakePaymentProvider,
} from '@integrations/payments/testing';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { InvalidatePublicCatalogUseCase } from '@modules/catalog';
import { SendCardRefundsUseCase } from '@modules/refunds/application/send-card-refunds.use-case';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Name = { ar: string; en: string };
type SeasonSlot = { id: string; start: string; end: string; capacity: number };
type SeasonBody = {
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
type VendorDay = {
  date: string;
  label: Name;
  hijriDay: number;
  methods: string;
  cookingAllowed: boolean;
  capacity: number;
  remaining: number;
  isAvailable: boolean;
  slots: SlotLeft[];
  cuts: {
    cutId: string;
    name: Name;
    available: boolean;
    unavailableReason: Name | null;
  }[];
};
type VendorDays = { vendorId: string; phase: string; days: VendorDay[] };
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
  fulfilment: {
    method: string;
    date: string;
    window: { start: string; end: string } | null;
    slot: { id: string; start: string; end: string } | null;
  } | null;
  issues: { code: string; lineId: string }[];
  canCheckout: boolean;
};
type OrderBody = {
  id: string;
  number: string;
  status: string;
  orderType: string;
  subtotalHalalas: number;
  deliveryFeeHalalas: number;
  totalHalalas: number;
  vatHalalas: number;
  canCancel: boolean;
  fulfilmentDate: string;
  window: { start: string; end: string } | null;
  adha: {
    slotId: string;
    slotStart: string;
    slotEnd: string;
    cancelUntil: string;
  } | null;
  refunds: { amountHalalas: number; destination: string; status: string }[];
};
type PlacedBody = {
  order: OrderBody;
  payment: { id: string; amountHalalas: number } | null;
};
type BoardStatus = {
  booked: number;
  capacity: number;
  percent: number;
  status: string;
};
type BoardBody = {
  hijriYear: number;
  phase: string;
  thresholds: { almostFullPercent: number };
  vendorCount: number;
  days: (BoardStatus & {
    date: string;
    label: Name;
    hijriDay: number;
    slots: (BoardStatus & {
      id: string;
      start: string;
      end: string;
      byMeatType: { meatTypeId: string | null; name: Name; count: number }[];
    })[];
    vendors: (BoardStatus & { vendorId: string; name: string })[];
  })[];
};
type AdhaVendor = {
  vendorId: string;
  owner: TestUser;
  productId: string;
  sizeId: string;
};

/** A square no other suite draws a zone at. */
const ZONE = {
  type: 'Polygon',
  coordinates: [
    [
      [56.0, 20.0],
      [56.2, 20.0],
      [56.2, 20.2],
      [56.0, 20.2],
      [56.0, 20.0],
    ],
  ],
};
const INSIDE = { latitude: 20.1, longitude: 56.1 };

/** Riyadh 12:00 on 2027-05-01: the season's early phase. */
const EARLY = new Date('2027-05-01T09:00:00.000Z');
/** Riyadh 12:00 on 2027-05-10: the direct phase. */
const DIRECT = new Date('2027-05-10T09:00:00.000Z');
/** Before booking opens: the phase is closed. */
const BEFORE_OPENING = new Date('2027-04-20T09:00:00.000Z');
const EID = '2027-05-16';
const TASHREEQ_1 = '2027-05-17';
const TASHREEQ_2 = '2027-05-18';
/** Eid day 07:00 Riyadh (04:00Z) less 48 hours. */
const EID_MORNING_CANCEL_UNTIL = '2027-05-14T04:00:00.000Z';

const PRICE = 165_000;
const FRIDGE_EXTRA = 1_500;

const SEASON_TABLES = [
  'adha_seasons',
  'adha_days',
  'adha_slots',
  'adha_slot_bookings',
] as const;

/**
 * Booking an Eid al-Adha sacrifice (ADH-API-1 #131 part 2, contract
 * docs/contracts/v11-part3/adha.md §1, §3.2, §4, §5, §6): Adha products shown by flag,
 * season and phase; the Adha-only cart; per-vendor slot capacity in carcasses through the
 * vendor days, the checkout days, the fulfilment and placing (a race on the last
 * carcass); no COD; the cancel window; the slot released or kept; the admin reschedule,
 * board and export; money case B to the halala. Black-box through the API, on one season
 * saved and activated through the admin routes, with a vendor of its own per test (slot
 * capacity is per vendor). Writes the `adha`, `cancellation`, `wallet` and `loyalty`
 * flags, the cut-offs and the cash-on-delivery rules on the shared settings row, all put
 * back after, so it runs in the serial phase. The clock is fixed (`CLOCK`).
 */
describe('Adha booking (e2e)', () => {
  const clock = new FixedClock(EARLY);
  const fake = new FakePaymentProvider();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let checkout: CheckoutSteps;
  let admin: TestUser;
  let options: CatalogOptions;
  /** Quarters, fridge cut, minced: catalog cutting styles of this suite. */
  let quarters: string;
  let fridge: string;
  let minced: string;
  let zoneId: string;
  let season: SeasonBody;
  let savedSettings: Prisma.OperationsSettingsUpdateInput;
  const savedSeason: Record<string, unknown[]> = {};
  const vendorIds: string[] = [];
  const customerIds: string[] = [];
  const staffIds: string[] = [];
  const roleIds: string[] = [];
  const tag = randomUUID().slice(0, 8);

  const setFlag = (flag: string, on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object(${flag}::text, ${on}::boolean)
    WHERE "singleton"`;

  const removeSeason = () =>
    prisma.$transaction(
      [...SEASON_TABLES]
        .reverse()
        .map((table) => prisma.$executeRawUnsafe(`DELETE FROM "${table}"`)),
    );

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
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
    await app.listen(0, '127.0.0.1');
    config.publicBaseUrl = await app.getUrl();
    vendors = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, vendors);
    checkout = new CheckoutSteps(vendors, catalog);

    const row = await prisma.operationsSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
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
    for (const table of SEASON_TABLES)
      savedSeason[table] = (
        await prisma.$queryRawUnsafe<{ row: unknown }[]>(
          `SELECT to_jsonb(t) AS row FROM "${table}" t`,
        )
      ).map(({ row: saved }) => saved);
    await removeSeason();
    await configureCutoffs({ time: null, leadDays: 0 });
    await prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        // COD is on for ready meat: an Adha cart must still never see it.
        codEnabled: true,
        codMaxOrderHalalas: null,
        codAllowedOrderTypes: ['ready_meat'],
        codConfirmation: 'review',
        minOrderHalalas: 0,
        deliveryFeeHalalas: 2_500,
        bookingHorizonDays: 14,
        closedDays: [],
        isPaused: false,
      },
    });
    for (const [flag, on] of [
      ['adha', true],
      ['cancellation', true],
      ['wallet', true],
      ['loyalty', false],
    ] as const)
      await setFlag(flag, on);

    admin = await vendors.admin();
    options = await catalog.options(admin);
    quarters = await catalog.listItem(admin, 'cutting-styles');
    fridge = await catalog.listItem(admin, 'cutting-styles');
    minced = await catalog.listItem(admin, 'cutting-styles');
    const zone = await catalog.http
      .post('/v1/admin/coverage-zones')
      .set(...bearer(admin))
      .send({
        name: { ar: 'منطقة الأضاحي', en: 'Adha zone' },
        city: 'الرياض',
        polygon: ZONE,
      })
      .expect(201);
    zoneId = (zone.body as { id: string }).id;

    season = (
      await catalog.http
        .put('/v1/admin/adha-season')
        .set(...bearer(admin))
        .send(seasonBody())
        .expect(200)
    ).body as SeasonBody;
    await activate();
  });

  beforeEach(async () => {
    clock.set(EARLY);
    await app.get(InvalidatePublicCatalogUseCase).execute();
  });

  afterAll(async () => {
    if (app === undefined) return;
    try {
      const orders = await prisma.order.findMany({
        where: { vendorId: { in: vendorIds } },
        select: { id: true },
      });
      const orderIds = orders.map(({ id }) => id);
      const payment = { order: { vendorId: { in: vendorIds } } };
      await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
      await prisma.orderRefund.deleteMany({
        where: { order: { vendorId: { in: vendorIds } } },
      });
      await prisma.walletTransaction.deleteMany({
        where: { wallet: { userId: { in: customerIds } } },
      });
      await prisma.wallet.deleteMany({
        where: { userId: { in: customerIds } },
      });
      await prisma.paymentEvent.deleteMany({ where: { payment } });
      await prisma.payment.deleteMany({ where: payment });
      const shipments = await prisma.shipment.findMany({
        where: { vendorId: { in: vendorIds } },
        select: { id: true },
      });
      await prisma.auditLog.deleteMany({
        where: {
          entityId: {
            in: [
              ...orderIds,
              ...shipments.map(({ id }) => id),
              ...customerIds,
              zoneId,
            ],
          },
        },
      });
      await prisma.auditLog.deleteMany({
        where: { actorId: admin?.userId, action: { startsWith: 'adha.' } },
      });
      await prisma.shipment.deleteMany({
        where: { vendorId: { in: vendorIds } },
      });
      await prisma.order.deleteMany({ where: { vendorId: { in: vendorIds } } });
      await prisma.adhaSlotBooking.deleteMany({
        where: { vendorId: { in: vendorIds } },
      });
      await prisma.dayCapacity.deleteMany({
        where: { vendorId: { in: vendorIds } },
      });
      await removeSeason();
      for (const table of SEASON_TABLES)
        for (const saved of savedSeason[table] ?? [])
          await prisma.$executeRawUnsafe(
            `INSERT INTO "${table}" SELECT * FROM jsonb_populate_record(NULL::"${table}", $1::jsonb)`,
            JSON.stringify(saved),
          );
      await prisma.operationsSettings.update({
        where: { singleton: true },
        data: savedSettings,
      });
      await prisma.staffMember.deleteMany({ where: { id: { in: staffIds } } });
      await prisma.staffRole.deleteMany({ where: { id: { in: roleIds } } });
      await prisma.coverageZone.deleteMany({ where: { id: zoneId } });
      await catalog.cleanUp();
      await vendors.cleanUp();
    } finally {
      await app.close();
    }
  });

  function bearer(user: TestUser): [string, string] {
    return ['Authorization', `Bearer ${user.accessToken}`];
  }
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;

  async function configureCutoffs(adha: {
    time: string | null;
    leadDays: number;
  }) {
    const row = await prisma.operationsSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
    await prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        cutoffs: {
          ...(row.cutoffs as Record<string, Prisma.InputJsonValue>),
          readyMeat: { time: null, leadDays: 0 },
          adha,
        },
      },
    });
  }

  const activate = () =>
    catalog.http
      .post('/v1/admin/adha-season/activate')
      .set(...bearer(admin))
      .expect(200);
  const deactivate = () =>
    catalog.http
      .post('/v1/admin/adha-season/deactivate')
      .set(...bearer(admin))
      .expect(200);

  /** The suite's season, as saved in beforeAll; `cancelUntilHoursBefore` changed only by the ADH-F4 test, which puts 48 back. */
  const seasonBody = (cancelUntilHoursBefore = 48) => ({
    hijriYear: 1448,
    bookingOpensAt: '2027-04-25T21:00:00.000Z',
    earlyBookingEndsAt: '2027-05-05T20:59:59.000Z',
    lastBookingDate: '2027-05-15',
    eidDate: EID,
    cancelUntilHoursBefore,
    days: [
      {
        date: EID,
        methods: 'both',
        cookingAllowed: false,
        allowedCutIds: [quarters, fridge],
        slots: [
          { start: '07:00', end: '11:00', capacity: 2 },
          { start: '13:00', end: '17:00', capacity: 5 },
        ],
      },
      {
        date: TASHREEQ_1,
        methods: 'delivery',
        cookingAllowed: true,
        allowedCutIds: [quarters, minced],
        slots: [{ start: '08:00', end: '14:00', capacity: 3 }],
      },
      {
        date: TASHREEQ_2,
        methods: 'pickup',
        cookingAllowed: false,
        allowedCutIds: [quarters, fridge, minced],
        slots: [{ start: '08:00', end: '12:00', capacity: 1 }],
      },
    ],
  });

  const slotId = (date: string, start: string): string => {
    const id = season.days
      .find((day) => day.date === date)
      ?.slots.find((slot) => slot.start === start)?.id;
    if (id === undefined) throw new Error(`No slot ${date} ${start}`);
    return id;
  };

  /** A vendor with one published Adha product offering the three cuts (quarters free, fridge +1500, minced free). */
  async function adhaVendor(label: string): Promise<AdhaVendor> {
    const vendor = await vendors.approvedVendor(label);
    vendorIds.push(vendor.vendorId);
    const productId = await adhaProduct(vendor.owner, [
      [quarters, 0],
      [fridge, FRIDGE_EXTRA],
      [minced, 0],
    ]);
    return {
      vendorId: vendor.vendorId,
      owner: vendor.owner,
      productId,
      sizeId: await sizeOf(productId),
    };
  }

  function adhaProduct(
    owner: TestUser,
    cuts: [string, number][],
  ): Promise<string> {
    return catalog.published(owner, admin, options, adhaBody(cuts));
  }

  const adhaBody = (cuts: [string, number][]) => ({
    orderType: 'adha',
    name: { ar: 'نعيمي', en: 'Naeemi' },
    sizes: [
      {
        approxWeightGrams: 20_000,
        priceHalalas: PRICE,
        tag: { ar: 'كبير', en: 'Large' },
      },
    ],
    cuttings: cuts.map(([cuttingStyleId, extraPriceHalalas]) => ({
      cuttingStyleId,
      extraPriceHalalas,
    })),
    packagings: [],
    exclusionItemIds: [],
    fulfilment: 'both',
  });

  async function sizeOf(productId: string): Promise<string> {
    const res = await catalog.http
      .get(`/v1/public/products/${productId}`)
      .expect(200);
    return (res.body as { sizes: { id: string }[] }).sizes[0]?.id ?? '';
  }

  async function customer(label: string): Promise<TestUser> {
    const user = await checkout.namedCustomer(label);
    customerIds.push(user.userId);
    return user;
  }

  const add = (user: TestUser, body: Record<string, unknown>) =>
    catalog.http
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

  async function regularLine(productId: string) {
    return {
      productId,
      sizeId: await sizeOf(productId),
      cuttingStyleId: options.cuttingStyleId,
      packaging: 'trays',
      exclusionItemIds: [options.exclusionItemId],
      quantity: 1,
    };
  }

  const cartOf = async (user: TestUser): Promise<CartBody> =>
    (
      await catalog.http
        .get('/v1/customer/cart')
        .set(...bearer(user))
        .expect(200)
    ).body as CartBody;

  const fulfil = (user: TestUser, body: Record<string, unknown>) =>
    catalog.http
      .patch('/v1/customer/cart/fulfilment')
      .set(...bearer(user))
      .send(body);

  async function addressOf(user: TestUser): Promise<string> {
    const res = await catalog.http
      .post('/v1/customer/addresses')
      .set(...bearer(user))
      .send({ label: 'البيت', location: INSIDE, city: 'الرياض' })
      .expect(201);
    return (res.body as { id: string }).id;
  }

  /** A named customer whose cart holds `quantity` carcasses of the vendor, with the slot chosen. */
  async function booked(
    label: string,
    vendor: AdhaVendor,
    date: string,
    start: string,
    {
      quantity = 1,
      cut = quarters,
      method = 'pickup',
    }: { quantity?: number; cut?: string; method?: 'pickup' | 'delivery' } = {},
  ): Promise<TestUser> {
    const user = await customer(label);
    await add(user, adhaLine(vendor, quantity, cut)).expect(200);
    await fulfil(user, {
      method,
      date,
      slotId: slotId(date, start),
      ...(method === 'delivery' ? { addressId: await addressOf(user) } : {}),
    }).expect(200);
    return user;
  }

  const place = (
    user: TestUser,
    body: object = { paymentMethod: 'mada' },
    key: string = randomUUID(),
  ): request.Test => checkout.place(user, key, body);

  async function credit(user: TestUser, amountHalalas: number) {
    await catalog.http
      .post(`/v1/admin/customers/${user.userId}/wallet/adjustments`)
      .set(...bearer(admin))
      .set('Idempotency-Key', randomUUID())
      .send({ type: 'credit', amountHalalas, reason: 'رصيد تجربة' })
      .expect(201);
  }

  /** Places the cart paid in full from the wallet (credited first): a confirmed order. */
  async function paidOrder(user: TestUser, extra: object = {}) {
    const cart = (
      await catalog.http
        .get('/v1/customer/cart')
        .set(...bearer(user))
        .expect(200)
    ).body as { totalHalalas: number };
    await credit(user, cart.totalHalalas);
    const placed = await place(user, {
      paymentMethod: 'wallet',
      ...extra,
    }).expect(201);
    const { order } = placed.body as PlacedBody;
    expect(order.status).toBe('confirmed');
    return order;
  }

  async function capture(paymentId: string) {
    const captured = fake.resolve(paymentId, 'captured');
    if (captured === null) throw new Error('Missing fake session');
    await catalog.http
      .post('/v1/webhooks/payments/fake')
      .set('Content-Type', 'application/json')
      .set(
        'x-fake-payment-signature',
        captured.headers['x-fake-payment-signature'],
      )
      .send(captured.rawBody.toString('utf8'))
      .expect(200);
  }

  const vendorDays = (query: Record<string, string>) =>
    catalog.http.get('/v1/public/adha-season/days').query(query);

  async function remaining(
    vendor: AdhaVendor,
    date: string,
    start: string,
  ): Promise<number> {
    const res = await vendorDays({ vendorId: vendor.vendorId }).expect(200);
    const slot = (res.body as VendorDays).days
      .find((day) => day.date === date)
      ?.slots.find((one) => one.start === start);
    if (slot === undefined) throw new Error(`No slot ${date} ${start}`);
    return slot.remaining;
  }

  /** The stored booking counter, not the public `remaining` (which also leaves out expired orders). */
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
        await catalog.http
          .get('/v1/customer/checkout/days')
          .query({ method })
          .set(...bearer(user))
          .expect(200)
      ).body as { items: CheckoutDay[] }
    ).items;

  const orderOf = async (user: TestUser, id: string): Promise<OrderBody> =>
    (
      await catalog.http
        .get(`/v1/customer/orders/${id}`)
        .set(...bearer(user))
        .expect(200)
    ).body as OrderBody;

  const customerCancel = (
    user: TestUser,
    orderId: string,
    refundTo = 'wallet',
  ) =>
    catalog.http
      .post(`/v1/customer/orders/${orderId}/cancel`)
      .set(...bearer(user))
      .set('Idempotency-Key', randomUUID())
      .send({ reason: 'changed_mind', refundTo });

  const adminCancel = (orderId: string) =>
    catalog.http
      .post(`/v1/admin/orders/${orderId}/cancel`)
      .set(...bearer(admin))
      .send({ reason: 'طلب العميل بالهاتف', refundTo: 'wallet' });

  const moveOrder = (owner: TestUser, id: string, to: string) =>
    catalog.http
      .post(`/v1/vendor/orders/${id}/transition`)
      .set(...bearer(owner))
      // An Adha order starts preparing only with its slaughter time (freshness).
      .send(
        to === 'preparing'
          ? { to, slaughteredAt: clock.now().toISOString() }
          : { to },
      )
      .expect(200);

  const publicIds = async (vendorId: string): Promise<string[]> =>
    (
      (
        await catalog.http
          .get('/v1/public/products')
          .query({ vendorId })
          .expect(200)
      ).body as { items: { id: string }[] }
    ).items.map(({ id }) => id);

  /** A staff member with these areas, signed in as an admin. */
  async function member(permissions: string[]): Promise<TestUser> {
    const role = await prisma.staffRole.create({
      data: { nameAr: `دور ${tag}`, nameEn: `Role ${tag}`, permissions },
    });
    roleIds.push(role.id);
    const phone = vendors.phone('adha-booking-staff');
    const user = await vendors.signIn(phone, 'customer');
    await prisma.userAccess.create({
      data: { userId: user.userId, audience: 'admin' },
    });
    const staff = await prisma.staffMember.create({
      data: { userId: user.userId, name: `موظف ${tag}`, roleId: role.id },
    });
    staffIds.push(staff.id);
    return vendors.signIn(phone, 'admin');
  }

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
      } else cell += ch;
    }
    expect(cell).toBe('');
    return rows;
  }

  describe('the adha flag off (§1)', () => {
    it('hides Adha products, disables the season routes and product type, and turns a cart line unavailable', async () => {
      const vendor = await adhaVendor('flag-off-vendor');
      const user = await booked('flag-off', vendor, EID, '13:00');
      const image = await catalog.image(vendor.owner, 'vendor');
      await setFlag('adha', false);
      try {
        await app.get(InvalidatePublicCatalogUseCase).execute();
        expect(await publicIds(vendor.vendorId)).not.toContain(
          vendor.productId,
        );
        const detail = await catalog.http
          .get(`/v1/public/products/${vendor.productId}`)
          .expect(404);
        expect(codeOf(detail.body)).toBe('NOT_FOUND');

        for (const res of [
          await vendorDays({ vendorId: vendor.vendorId }),
          await catalog.http
            .get('/v1/admin/adha-season/board')
            .set(...bearer(admin)),
          await catalog.http
            .get(`/v1/admin/adha-season/days/${EID}/export`)
            .set(...bearer(admin)),
        ]) {
          expect(res.status).toBe(404);
          expect(res.body).toMatchObject({
            code: 'FEATURE_DISABLED',
            details: { feature: 'adha' },
          });
        }

        const created = await catalog.http
          .post('/v1/vendor/products')
          .set(...bearer(vendor.owner))
          .send(catalog.body(options, [image], adhaBody([[quarters, 0]])))
          .expect(404);
        expect(created.body).toMatchObject({
          code: 'FEATURE_DISABLED',
          details: { feature: 'adha' },
        });
        // The admin creates the type too; an edit refuses it sent or kept (no orderType).
        const adminImage = await catalog.image(admin, 'admin');
        const adhaOnly = adhaBody([[quarters, 0]]);
        // An edit carries no fulfilment (the product keeps its own).
        const edit = {
          ...catalog.body(options, [image], adhaOnly),
          fulfilment: undefined,
        };
        for (const res of [
          await catalog.http
            .post('/v1/admin/products')
            .set(...bearer(admin))
            .send(catalog.body(options, [adminImage], adhaOnly)),
          await catalog.http
            .put(`/v1/vendor/products/${vendor.productId}`)
            .set(...bearer(vendor.owner))
            .send(edit),
          await catalog.http
            .put(`/v1/vendor/products/${vendor.productId}`)
            .set(...bearer(vendor.owner))
            .send({ ...edit, orderType: undefined }),
        ]) {
          expect({
            status: res.status,
            body: res.body as unknown,
          }).toMatchObject({
            status: 404,
            body: { code: 'FEATURE_DISABLED', details: { feature: 'adha' } },
          });
        }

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
        for (const method of ['pickup', 'delivery']) {
          const days = await catalog.http
            .get('/v1/customer/checkout/days')
            .query({ method })
            .set(...bearer(user));
          expect({ status: days.status, body: days.body as unknown }).toEqual({
            status: 200,
            body: { items: [] },
          });
        }
        const methods = await catalog.http
          .get('/v1/customer/checkout/payment-methods')
          .set(...bearer(user))
          .expect(200);
        expect(
          (methods.body as { items: { method: string }[] }).items.map(
            (item) => item.method,
          ),
        ).not.toContain('cod');
        const placed = await place(user);
        expect(placed.status).not.toBe(201);
        expect(codeOf(placed.body)).toBe('ITEM_UNAVAILABLE');
      } finally {
        await setFlag('adha', true);
      }
    });
  });

  it('shows Adha products only while the season is active and its phase is early or direct (§1, §2.3)', async () => {
    const vendor = await adhaVendor('visibility-vendor');
    const shown = async (expected: boolean) => {
      await app.get(InvalidatePublicCatalogUseCase).execute();
      expect(
        (await publicIds(vendor.vendorId)).includes(vendor.productId),
      ).toBe(expected);
      await catalog.http
        .get(`/v1/public/products/${vendor.productId}`)
        .expect(expected ? 200 : 404);
    };
    await shown(true);
    clock.set(DIRECT);
    await shown(true);

    clock.set(BEFORE_OPENING);
    await shown(false);
    const closed = await vendorDays({ vendorId: vendor.vendorId }).expect(200);
    expect((closed.body as VendorDays).phase).toBe('closed');
    expect(
      (closed.body as VendorDays).days.every((day) => !day.isAvailable),
    ).toBe(true);
    // A product hidden by the phase is not a visible Adha product of the vendor.
    await vendorDays({
      vendorId: vendor.vendorId,
      productId: vendor.productId,
    }).expect(404);

    clock.set(EARLY);
    await deactivate();
    try {
      await shown(false);
      const inactive = await vendorDays({ vendorId: vendor.vendorId }).expect(
        404,
      );
      expect(codeOf(inactive.body)).toBe('NOT_FOUND');
    } finally {
      await activate();
    }
    await shown(true);
  });

  describe('cart isolation (§4.2)', () => {
    it('refuses a regular product into an Adha cart and an Adha product into a regular cart, same store or not', async () => {
      const vendor = await adhaVendor('isolated-vendor');
      const regular = await catalog.published(vendor.owner, admin, options);
      const other = await vendors.approvedVendor('isolated-other');
      vendorIds.push(other.vendorId);
      const otherRegular = await catalog.published(other.owner, admin, options);

      const adhaFirst = await customer('isolated-adha-first');
      await add(adhaFirst, adhaLine(vendor)).expect(200);
      for (const productId of [regular, otherRegular]) {
        const refused = await add(
          adhaFirst,
          await regularLine(productId),
        ).expect(409);
        expect(refused.body).toMatchObject({
          code: 'ADHA_CART_ISOLATED',
          details: { cartOrderType: 'adha', productOrderType: 'ready_meat' },
        });
      }
      expect((await cartOf(adhaFirst)).lines).toHaveLength(1);

      for (const productId of [regular, otherRegular]) {
        const user = await customer(`isolated-regular-first-${productId}`);
        await add(user, await regularLine(productId)).expect(200);
        // Isolation is checked before CART_VENDOR_MISMATCH.
        const refused = await add(user, adhaLine(vendor)).expect(409);
        expect(refused.body).toMatchObject({
          code: 'ADHA_CART_ISOLATED',
          details: { cartOrderType: 'ready_meat', productOrderType: 'adha' },
        });
        expect((await cartOf(user)).orderType).toBe('ready_meat');
      }
    });

    it('continues with replaceCart: the cart emptied, its fulfilment cleared, the Adha line added', async () => {
      const vendor = await adhaVendor('replace-vendor');
      const regular = await catalog.published(vendor.owner, admin, options);
      const user = await customer('replace');
      await add(user, await regularLine(regular)).expect(200);
      await checkout.choosePickupDay(user);
      expect((await cartOf(user)).fulfilment).not.toBeNull();

      const replaced = await add(
        user,
        adhaLine(vendor, 1, quarters, { replaceCart: true }),
      ).expect(200);

      const cart = replaced.body as CartBody;
      expect(cart.orderType).toBe('adha');
      expect(cart.lines.map((line) => line.productId)).toEqual([
        vendor.productId,
      ]);
      expect(cart.fulfilment).toBeNull();
      expect(await cartOf(user)).toEqual(cart);

      const back = await add(user, {
        ...(await regularLine(regular)),
        replaceCart: true,
      }).expect(200);
      expect((back.body as CartBody).orderType).toBe('ready_meat');
      expect((back.body as CartBody).lines).toHaveLength(1);
    });

    it('lets a guest Adha cart replace an account cart of regular meat on merge', async () => {
      const vendor = await adhaVendor('merge-vendor');
      const regular = await catalog.published(vendor.owner, admin, options);
      const user = await customer('merge');
      await add(user, await regularLine(regular)).expect(200);

      const res = await catalog.http
        .post('/v1/customer/cart/merge')
        .set(...bearer(user))
        .send({ mergeId: randomUUID(), items: [adhaLine(vendor, 2)] })
        .expect(200);

      const body = res.body as {
        cart: CartBody;
        replacedPreviousCart: boolean;
      };
      expect(body.replacedPreviousCart).toBe(true);
      expect(body.cart.orderType).toBe('adha');
      expect(body.cart.lines.map((line) => line.productId)).toEqual([
        vendor.productId,
      ]);
    });
  });

  describe('vendor days (§3.2)', () => {
    it('answers no day for an active vendor with no Adha product (QA ADH-F6)', async () => {
      const plain = await vendors.approvedVendor('days-no-adha');
      vendorIds.push(plain.vendorId);

      const res = await vendorDays({ vendorId: plain.vendorId }).expect(200);
      expect(res.body).toMatchObject({ vendorId: plain.vendorId, days: [] });
    });

    it('answers the remaining carcasses of this vendor per slot and day, with the cuts each day allows', async () => {
      const vendor = await adhaVendor('days-vendor');
      const other = await adhaVendor('days-other');
      const user = await booked('days-full', vendor, EID, '07:00', {
        quantity: 2,
      });
      await paidOrder(user);

      const res = await vendorDays({ vendorId: vendor.vendorId }).expect(200);
      const body = res.body as VendorDays;
      expect(body.vendorId).toBe(vendor.vendorId);
      expect(body.phase).toBe('early');
      expect(body.days.map((day) => day.date)).toEqual([
        EID,
        TASHREEQ_1,
        TASHREEQ_2,
      ]);
      const [eid, first] = body.days;
      expect(eid).toMatchObject({
        label: { ar: 'يوم العيد', en: 'Eid day' },
        hijriDay: 10,
        methods: 'both',
        cookingAllowed: false,
        capacity: 7,
        remaining: 5,
        isAvailable: true,
        slots: [
          {
            id: slotId(EID, '07:00'),
            start: '07:00',
            end: '11:00',
            capacity: 2,
            remaining: 0,
            isAvailable: false,
          },
          {
            id: slotId(EID, '13:00'),
            start: '13:00',
            end: '17:00',
            capacity: 5,
            remaining: 5,
            isAvailable: true,
          },
        ],
      });
      const cuts = (day: VendorDay | undefined) =>
        Object.fromEntries(
          (day?.cuts ?? []).map((cut) => [cut.cutId, cut.available]),
        );
      expect(cuts(eid)).toEqual({
        [quarters]: true,
        [fridge]: true,
        [minced]: false,
      });
      expect(eid?.cuts.find((cut) => cut.cutId === minced)).toMatchObject({
        unavailableReason: {
          ar: 'هذا التقطيع غير متاح في هذا اليوم',
          en: 'This cut is not available on this day',
        },
      });
      expect(eid?.cuts.find((cut) => cut.cutId === quarters)).toMatchObject({
        unavailableReason: null,
      });
      expect(cuts(first)).toEqual({
        [quarters]: true,
        [fridge]: false,
        [minced]: true,
      });

      // Capacity is per vendor: the other store's morning slot is untouched.
      expect(await remaining(other, EID, '07:00')).toBe(2);
    });

    it('marks a day unavailable once every slot is full, and narrows the cuts to one product', async () => {
      const vendor = await adhaVendor('days-product');
      const onlyQuarters = await adhaProduct(vendor.owner, [[quarters, 0]]);
      const user = await booked('days-day-full', vendor, TASHREEQ_2, '08:00');
      await paidOrder(user);

      const all = (await vendorDays({ vendorId: vendor.vendorId }).expect(200))
        .body as VendorDays;
      expect(all.days.find((day) => day.date === TASHREEQ_2)).toMatchObject({
        remaining: 0,
        isAvailable: false,
      });

      const narrowed = (
        await vendorDays({
          vendorId: vendor.vendorId,
          productId: onlyQuarters,
        }).expect(200)
      ).body as VendorDays;
      for (const day of narrowed.days)
        expect(day.cuts.map((cut) => cut.cutId)).toEqual([quarters]);
    });

    it('answers NOT_FOUND for an unknown vendor or a product that is not one of its visible Adha products, and VALIDATION_FAILED for a bad id', async () => {
      const vendor = await adhaVendor('days-not-found');
      const other = await adhaVendor('days-not-found-other');
      const regular = await catalog.published(vendor.owner, admin, options);
      const missing: Record<string, string>[] = [
        { vendorId: randomUUID() },
        { vendorId: vendor.vendorId, productId: regular },
        { vendorId: vendor.vendorId, productId: other.productId },
        { vendorId: vendor.vendorId, productId: randomUUID() },
      ];
      for (const query of missing) {
        const res = await vendorDays(query).expect(404);
        expect(codeOf(res.body)).toBe('NOT_FOUND');
      }
      const invalid: Record<string, string>[] = [
        {},
        { vendorId: 'not-a-uuid' },
      ];
      for (const query of invalid) {
        const res = await vendorDays(query).expect(400);
        expect(codeOf(res.body)).toBe('VALIDATION_FAILED');
      }
    });
  });

  describe('checkout days (§4.3)', () => {
    it('answers season days only, by method, with labels, the window of the slots and the slots left', async () => {
      const vendor = await adhaVendor('checkout-days');
      const user = await customer('checkout-days');
      await add(user, adhaLine(vendor)).expect(200);

      const delivery = await checkoutDays(user, 'delivery');
      expect(delivery.map((day) => day.date)).toEqual([EID, TASHREEQ_1]);
      expect(delivery[0]).toEqual({
        date: EID,
        isAvailable: true,
        reason: null,
        window: { start: '07:00', end: '17:00' },
        label: { ar: 'يوم العيد', en: 'Eid day' },
        hijriDay: 10,
        slots: [
          {
            id: slotId(EID, '07:00'),
            start: '07:00',
            end: '11:00',
            capacity: 2,
            remaining: 2,
            isAvailable: true,
          },
          {
            id: slotId(EID, '13:00'),
            start: '13:00',
            end: '17:00',
            capacity: 5,
            remaining: 5,
            isAvailable: true,
          },
        ],
      });
      expect(delivery[1]).toMatchObject({
        date: TASHREEQ_1,
        window: { start: '08:00', end: '14:00' },
        label: { ar: 'أول أيام التشريق', en: '1st day of Tashreeq' },
        hijriDay: 11,
      });
      const pickup = await checkoutDays(user, 'pickup');
      expect(pickup.map((day) => day.date)).toEqual([EID, TASHREEQ_2]);
    });

    it('answers FULFILMENT_NOT_SUPPORTED for pickup days of a delivery-only Adha cart', async () => {
      const vendor = await adhaVendor('checkout-delivery-only');
      const productId = await catalog.published(vendor.owner, admin, options, {
        ...adhaBody([[quarters, 0]]),
        fulfilment: 'delivery',
      });
      const user = await customer('checkout-delivery-only');
      await add(user, {
        ...adhaLine(vendor),
        productId,
        sizeId: await sizeOf(productId),
      }).expect(200);

      const res = await catalog.http
        .get('/v1/customer/checkout/days')
        .query({ method: 'pickup' })
        .set(...bearer(user))
        .expect(422);

      expect(codeOf(res.body)).toBe('FULFILMENT_NOT_SUPPORTED');
      expect(
        (await checkoutDays(user, 'delivery')).map((day) => day.date),
      ).toEqual([EID, TASHREEQ_1]);
    });

    it('says FULL when every slot of the day is full for the cart’s store, and lists the full slots', async () => {
      const vendor = await adhaVendor('checkout-full');
      await paidOrder(
        await booked('checkout-full-first', vendor, TASHREEQ_2, '08:00'),
      );
      const user = await customer('checkout-full-second');
      await add(user, adhaLine(vendor)).expect(200);

      const pickup = await checkoutDays(user, 'pickup');
      expect(pickup.find((day) => day.date === TASHREEQ_2)).toMatchObject({
        isAvailable: false,
        reason: 'FULL',
        slots: [{ remaining: 0, isAvailable: false }],
      });
      expect(pickup.find((day) => day.date === EID)).toMatchObject({
        isAvailable: true,
        reason: null,
      });
    });

    it('says CUT_NOT_ALLOWED on a day whose allowed cuts leave out a line’s cut', async () => {
      const vendor = await adhaVendor('checkout-cut');
      const user = await customer('checkout-cut');
      await add(user, adhaLine(vendor, 1, minced)).expect(200);

      const delivery = await checkoutDays(user, 'delivery');
      expect(delivery.find((day) => day.date === EID)).toMatchObject({
        isAvailable: false,
        reason: 'CUT_NOT_ALLOWED',
      });
      expect(delivery.find((day) => day.date === TASHREEQ_1)).toMatchObject({
        isAvailable: true,
        reason: null,
      });
    });

    it('says PAST_CUTOFF for a day past cutoffs.adha, and refuses it in the fulfilment', async () => {
      const vendor = await adhaVendor('checkout-cutoff');
      const user = await customer('checkout-cutoff');
      await add(user, adhaLine(vendor)).expect(200);
      await configureCutoffs({ time: '20:00', leadDays: 3 });
      try {
        // Riyadh 21:00 on the 13th: past 20:00 three days before Eid day only.
        clock.set(new Date('2027-05-13T18:00:00.000Z'));
        const delivery = await checkoutDays(user, 'delivery');
        expect(delivery.find((day) => day.date === EID)).toMatchObject({
          isAvailable: false,
          reason: 'PAST_CUTOFF',
        });
        expect(delivery.find((day) => day.date === TASHREEQ_1)).toMatchObject({
          isAvailable: true,
        });
        const refused = await fulfil(user, {
          method: 'pickup',
          date: EID,
          slotId: slotId(EID, '13:00'),
        }).expect(409);
        expect(refused.body).toMatchObject({
          code: 'DAY_NOT_AVAILABLE',
          details: { reason: 'PAST_CUTOFF' },
        });
      } finally {
        await configureCutoffs({ time: null, leadDays: 0 });
      }
    });
  });

  describe('fulfilment (§4.4)', () => {
    it('saves the slot: the PATCH answers what GET /cart answers, the window is the slot’s', async () => {
      const vendor = await adhaVendor('fulfil-ok');
      const user = await customer('fulfil-ok');
      await add(user, adhaLine(vendor)).expect(200);
      const addressId = await addressOf(user);

      const res = await fulfil(user, {
        method: 'delivery',
        addressId,
        date: EID,
        slotId: slotId(EID, '13:00'),
      }).expect(200);

      expect(res.body).toEqual(await cartOf(user));
      expect((res.body as CartBody).fulfilment).toMatchObject({
        method: 'delivery',
        date: EID,
        window: { start: '13:00', end: '17:00' },
        slot: { id: slotId(EID, '13:00'), start: '13:00', end: '17:00' },
      });
      const pickup = await fulfil(user, {
        method: 'pickup',
        date: EID,
        slotId: slotId(EID, '07:00'),
      }).expect(200);
      expect((pickup.body as CartBody).fulfilment).toMatchObject({
        window: { start: '07:00', end: '11:00' },
        slot: { id: slotId(EID, '07:00') },
      });
    });

    it('refuses a missing slot, a slot of another day and a slot for a regular cart (ADHA_SLOT_REQUIRED)', async () => {
      const vendor = await adhaVendor('fulfil-slot');
      const user = await customer('fulfil-slot');
      await add(user, adhaLine(vendor)).expect(200);
      const missing = await fulfil(user, {
        method: 'pickup',
        date: EID,
      }).expect(422);
      expect(missing.body).toMatchObject({
        code: 'ADHA_SLOT_REQUIRED',
        details: { reason: 'missing' },
      });
      const notOnDate = await fulfil(user, {
        method: 'pickup',
        date: EID,
        slotId: slotId(TASHREEQ_2, '08:00'),
      }).expect(422);
      expect(notOnDate.body).toMatchObject({
        code: 'ADHA_SLOT_REQUIRED',
        details: { reason: 'notOnDate' },
      });

      const regular = await catalog.published(vendor.owner, admin, options);
      const plain = await customer('fulfil-slot-regular');
      await add(plain, await regularLine(regular)).expect(200);
      const days = (
        await catalog.http
          .get('/v1/customer/checkout/days?method=pickup')
          .set(...bearer(plain))
          .expect(200)
      ).body as { items: CheckoutDay[] };
      const day = days.items.find((one) => one.isAvailable);
      expect(day).toBeDefined();
      expect(day).toMatchObject({ label: null, hijriDay: null, slots: null });
      const notAdha = await fulfil(plain, {
        method: 'pickup',
        date: day?.date,
        slotId: slotId(EID, '07:00'),
      }).expect(422);
      expect(notAdha.body).toMatchObject({
        code: 'ADHA_SLOT_REQUIRED',
        details: { reason: 'notAdhaCart' },
      });
      // Without a slot the regular cart is as today.
      const plainCart = await fulfil(plain, {
        method: 'pickup',
        date: day?.date,
      }).expect(200);
      expect((plainCart.body as CartBody).fulfilment?.slot).toBeNull();
    });

    it('refuses a day outside the season, a cut the day leaves out and a method it does not offer', async () => {
      const vendor = await adhaVendor('fulfil-refused');
      const user = await customer('fulfil-refused');
      await add(user, adhaLine(vendor)).expect(200);
      const notSeason = await fulfil(user, {
        method: 'pickup',
        date: '2027-05-19',
        slotId: slotId(EID, '07:00'),
      }).expect(409);
      expect(notSeason.body).toMatchObject({
        code: 'DAY_NOT_AVAILABLE',
        details: { reason: 'NOT_SEASON_DAY' },
      });
      const method = await fulfil(user, {
        method: 'pickup',
        date: TASHREEQ_1,
        slotId: slotId(TASHREEQ_1, '08:00'),
      }).expect(422);
      expect(codeOf(method.body)).toBe('FULFILMENT_NOT_SUPPORTED');

      const mincedUser = await customer('fulfil-refused-cut');
      const cart = (
        await add(mincedUser, adhaLine(vendor, 1, minced)).expect(200)
      ).body as CartBody;
      const cut = await fulfil(mincedUser, {
        method: 'pickup',
        date: EID,
        slotId: slotId(EID, '07:00'),
      }).expect(422);
      const error = cut.body as ErrorResponseBody & {
        details: { date: string; lineIds: string[]; allowedCutIds: string[] };
      };
      expect(error.code).toBe('ADHA_CUT_NOT_ALLOWED');
      expect(error.details.date).toBe(EID);
      expect(error.details.lineIds).toEqual([cart.lines[0]?.id]);
      expect([...error.details.allowedCutIds].sort()).toEqual(
        [quarters, fridge].sort(),
      );
    });

    it('refuses a slot with fewer carcasses left than the cart holds (DAY_FULL)', async () => {
      const vendor = await adhaVendor('fulfil-day-full');
      const user = await customer('fulfil-day-full');
      await add(user, adhaLine(vendor, 2)).expect(200);
      const res = await fulfil(user, {
        method: 'pickup',
        date: TASHREEQ_2,
        slotId: slotId(TASHREEQ_2, '08:00'),
      }).expect(409);
      expect(res.body).toMatchObject({
        code: 'DAY_FULL',
        details: { slotId: slotId(TASHREEQ_2, '08:00'), remaining: 1 },
      });
    });
  });

  it('never offers COD to an Adha cart, and refuses placing with it (§4.5)', async () => {
    const vendor = await adhaVendor('no-cod');
    const user = await booked('no-cod', vendor, EID, '13:00');
    const methods = await catalog.http
      .get('/v1/customer/checkout/payment-methods')
      .set(...bearer(user))
      .expect(200);
    expect(
      (methods.body as { items: { method: string }[] }).items.map(
        (item) => item.method,
      ),
    ).not.toContain('cod');

    const res = await place(user, { paymentMethod: 'cod' }).expect(422);
    expect(res.body).toMatchObject({
      code: 'PAYMENT_METHOD_NOT_AVAILABLE',
      details: { method: 'cod' },
    });
    expect(await remaining(vendor, EID, '13:00')).toBe(5);
  });

  describe('placing and capacity (§4.4)', () => {
    it('gives the last carcass of a slot to one of two orders at once; the other is DAY_FULL; another store’s capacity is its own', async () => {
      const vendor = await adhaVendor('race');
      const first = await booked('race-a', vendor, TASHREEQ_2, '08:00');
      const second = await booked('race-b', vendor, TASHREEQ_2, '08:00');

      const results = await Promise.all([place(first), place(second)]);

      expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
      const refused = results.find((res) => res.status === 409);
      expect(refused?.body).toMatchObject({
        code: 'DAY_FULL',
        details: { slotId: slotId(TASHREEQ_2, '08:00'), remaining: 0 },
      });
      expect(await remaining(vendor, TASHREEQ_2, '08:00')).toBe(0);
      expect(
        await prisma.order.count({
          where: { vendorId: vendor.vendorId, status: { not: 'cancelled' } },
        }),
      ).toBe(1);
      const placed = results.find((res) => res.status === 201);
      expect((placed?.body as PlacedBody).order).toMatchObject({
        orderType: 'adha',
        fulfilmentDate: TASHREEQ_2,
        window: { start: '08:00', end: '12:00' },
        adha: {
          slotId: slotId(TASHREEQ_2, '08:00'),
          slotStart: '08:00',
          slotEnd: '12:00',
        },
      });

      const other = await adhaVendor('race-other');
      const third = await booked('race-c', other, TASHREEQ_2, '08:00');
      await place(third).expect(201);
      expect(await remaining(other, TASHREEQ_2, '08:00')).toBe(0);
      expect(await remaining(vendor, TASHREEQ_2, '08:00')).toBe(0);
    });

    it('answers the first order again for the same Idempotency-Key, booking once', async () => {
      const vendor = await adhaVendor('idempotent');
      const user = await booked('idempotent', vendor, EID, '13:00', {
        quantity: 2,
      });
      const key = randomUUID();

      const first = await place(user, { paymentMethod: 'mada' }, key).expect(
        201,
      );
      const again = await place(user, { paymentMethod: 'mada' }, key).expect(
        201,
      );

      expect((again.body as PlacedBody).order.id).toBe(
        (first.body as PlacedBody).order.id,
      );
      expect(await remaining(vendor, EID, '13:00')).toBe(3);
    });
  });

  describe('releasing the slot (§4.4)', () => {
    it('gives the slot back when the customer cancels a confirmed order', async () => {
      const vendor = await adhaVendor('release-cancel');
      const user = await booked('release-cancel', vendor, EID, '07:00', {
        quantity: 2,
      });
      const order = await paidOrder(user);
      expect(await remaining(vendor, EID, '07:00')).toBe(0);
      expect(await bookedRaw(vendor, EID, '07:00')).toBe(2);
      // Adha never books ordinary day capacity.
      expect(
        await prisma.dayCapacity.count({
          where: { vendorId: vendor.vendorId },
        }),
      ).toBe(0);

      await customerCancel(user, order.id).expect(200);

      expect(await remaining(vendor, EID, '07:00')).toBe(2);
      expect(await bookedRaw(vendor, EID, '07:00')).toBe(0);

      // A second cancel is refused and releases nothing again.
      await customerCancel(user, order.id).expect(409);
      expect(await bookedRaw(vendor, EID, '07:00')).toBe(0);
      expect(await remaining(vendor, EID, '07:00')).toBe(2);
    });

    it('keeps the slot booked when the order is cancelled after preparing started', async () => {
      const vendor = await adhaVendor('release-preparing');
      const user = await booked('release-preparing', vendor, EID, '07:00');
      const order = await paidOrder(user);
      await moveOrder(vendor.owner, order.id, 'preparing');

      const refused = await customerCancel(user, order.id).expect(409);
      expect(codeOf(refused.body)).toBe('CANCEL_NOT_ALLOWED');
      await adminCancel(order.id).expect(200);

      expect(await remaining(vendor, EID, '07:00')).toBe(1);
      expect(await bookedRaw(vendor, EID, '07:00')).toBe(1);

      // QA P-6: the board counts the kept carcass too, booked = capacity − public remaining.
      const res = await catalog.http
        .get('/v1/admin/adha-season/board')
        .query({ vendorId: vendor.vendorId })
        .set(...bearer(admin))
        .expect(200);
      const day = (res.body as BoardBody).days.find((one) => one.date === EID);
      const slot = day?.slots.find((one) => one.start === '07:00');
      expect(slot).toMatchObject({ booked: 1, capacity: 2, percent: 50 });
      expect(slot?.byMeatType).toEqual([]);
      expect(day?.vendors).toEqual([
        expect.objectContaining({ vendorId: vendor.vendorId, booked: 1 }),
      ]);
    });

    it('releases the slot of an unpaid order past its payment deadline', async () => {
      const vendor = await adhaVendor('release-expiry');
      const user = await booked('release-expiry', vendor, EID, '07:00', {
        quantity: 2,
      });
      const placed = await place(user).expect(201);
      expect((placed.body as PlacedBody).order.status).toBe('pending_payment');
      expect(await remaining(vendor, EID, '07:00')).toBe(0);

      clock.set(new Date(EARLY.getTime() + 16 * 60_000));

      expect(await remaining(vendor, EID, '07:00')).toBe(2);
      const next = await booked('release-expiry-next', vendor, EID, '07:00', {
        quantity: 2,
      });
      await place(next).expect(201);

      // Released once, whether on read or by the day's expiry at placing: only the new 2 count.
      expect(await bookedRaw(vendor, EID, '07:00')).toBe(2);
      expect(await remaining(vendor, EID, '07:00')).toBe(0);
      expect(
        await prisma.order.findUnique({
          where: { id: (placed.body as PlacedBody).order.id },
          select: { status: true },
        }),
      ).toEqual({ status: 'cancelled' });
      expect(
        await prisma.dayCapacity.count({
          where: { vendorId: vendor.vendorId },
        }),
      ).toBe(0);
    });
  });

  describe('the cancel window (§4.6)', () => {
    it('lets the customer cancel until cancelUntil, with the refund, and says so on the order', async () => {
      const vendor = await adhaVendor('window-open');
      const user = await booked('window-open', vendor, EID, '07:00');
      const order = await paidOrder(user);
      const detail = await orderOf(user, order.id);
      expect(detail).toMatchObject({
        canCancel: true,
        adha: {
          slotId: slotId(EID, '07:00'),
          slotStart: '07:00',
          slotEnd: '11:00',
          cancelUntil: EID_MORNING_CANCEL_UNTIL,
        },
      });

      clock.set(new Date(EID_MORNING_CANCEL_UNTIL));
      await catalog.http
        .get(`/v1/customer/orders/${order.id}/cancellation-quote`)
        .set(...bearer(user))
        .expect(200);
      const res = await customerCancel(user, order.id).expect(200);

      expect(res.body).toMatchObject({
        status: 'cancelled',
        refunds: [
          {
            amountHalalas: order.totalHalalas,
            destination: 'wallet',
            status: 'succeeded',
          },
        ],
      });
    });

    it('keeps an order’s cancelUntil when the season’s hours change after it was placed, and fixes the new hours on the next order (QA ADH-F4)', async () => {
      const vendor = await adhaVendor('window-fixed');
      const first = await booked('window-fixed', vendor, EID, '07:00');
      const before = await paidOrder(first);
      const putHours = (hours: number) =>
        catalog.http
          .put('/v1/admin/adha-season')
          .set(...bearer(admin))
          .send(seasonBody(hours))
          .expect(200);
      try {
        await putHours(74);
        const kept = await orderOf(first, before.id);
        expect(kept).toMatchObject({
          adha: { cancelUntil: EID_MORNING_CANCEL_UNTIL },
        });

        const next = await booked('window-fixed-next', vendor, EID, '07:00');
        const after = await paidOrder(next);
        expect(await orderOf(next, after.id)).toMatchObject({
          adha: {
            cancelUntil: new Date(
              Date.parse(EID_MORNING_CANCEL_UNTIL) - 26 * 3_600_000,
            ).toISOString(),
          },
        });
        // The fixed clock places both at one instant: compare by id, not by order.
        const hours = new Map(
          (
            await prisma.order.findMany({
              where: { id: { in: [before.id, after.id] } },
              select: { id: true, adhaCancelHoursBefore: true },
            })
          ).map((row) => [row.id, row.adhaCancelHoursBefore]),
        );
        expect(hours.get(before.id)).toBe(48);
        expect(hours.get(after.id)).toBe(74);
      } finally {
        await putHours(48);
      }
    });

    it('refuses the customer after cancelUntil (ADHA_CANCEL_WINDOW_CLOSED), while an admin still cancels', async () => {
      const vendor = await adhaVendor('window-closed');
      const user = await booked('window-closed', vendor, EID, '07:00');
      const order = await paidOrder(user);

      clock.set(new Date(Date.parse(EID_MORNING_CANCEL_UNTIL) + 1_000));
      expect(await orderOf(user, order.id)).toMatchObject({
        status: 'confirmed',
        canCancel: false,
        adha: { cancelUntil: EID_MORNING_CANCEL_UNTIL },
      });
      const quote = await catalog.http
        .get(`/v1/customer/orders/${order.id}/cancellation-quote`)
        .set(...bearer(user))
        .expect(409);
      const cancel = await customerCancel(user, order.id).expect(409);
      for (const res of [quote, cancel])
        expect(res.body).toMatchObject({
          code: 'ADHA_CANCEL_WINDOW_CLOSED',
          details: { cancelUntil: EID_MORNING_CANCEL_UNTIL },
        });
      expect(
        await prisma.orderRefund.count({ where: { orderId: order.id } }),
      ).toBe(0);

      const res = await adminCancel(order.id).expect(200);
      expect(res.body).toMatchObject({ status: 'cancelled' });
    });

    it('answers adha null on an ordinary order', async () => {
      const vendor = await adhaVendor('window-ordinary');
      const regular = await catalog.published(vendor.owner, admin, options);
      const user = await customer('window-ordinary');
      await add(user, await regularLine(regular)).expect(200);
      await checkout.choosePickupDay(user);
      const placed = await place(user, { paymentMethod: 'cod' }).expect(201);
      expect((placed.body as PlacedBody).order.adha).toBeNull();
    });
  });

  it('answers the slot as the window of a paid Adha pickup order to the customer, the vendor and the admin (§4.4)', async () => {
    const vendor = await adhaVendor('pickup-window');
    const user = await booked('pickup-window', vendor, EID, '13:00');
    const order = await paidOrder(user);
    const slot = { start: '13:00', end: '17:00' };
    const expected = {
      window: slot,
      adha: {
        slotId: slotId(EID, '13:00'),
        slotStart: slot.start,
        slotEnd: slot.end,
      },
    };
    expect(order).toMatchObject(expected);

    for (const [path, reader] of [
      [`/v1/customer/orders/${order.id}`, user],
      [`/v1/vendor/orders/${order.id}`, vendor.owner],
      [`/v1/admin/orders/${order.id}`, admin],
    ] as const) {
      const res = await catalog.http
        .get(path)
        .set(...bearer(reader))
        .expect(200);
      expect({ path, body: res.body as unknown }).toMatchObject({
        path,
        body: { fulfilment: 'pickup', ...expected },
      });
    }
  });

  it('reschedules an Adha delivery to another slot, moving its booking (§4.4)', async () => {
    const vendor = await adhaVendor('reschedule');
    const user = await booked('reschedule', vendor, EID, '07:00', {
      method: 'delivery',
    });
    const order = await paidOrder(user);
    await moveOrder(vendor.owner, order.id, 'preparing');
    await moveOrder(vendor.owner, order.id, 'ready');
    const reschedule = (body: object) =>
      catalog.http
        .post(`/v1/admin/orders/${order.id}/reschedule`)
        .set(...bearer(admin))
        .send(body);

    const missing = await reschedule({ date: EID }).expect(422);
    expect(codeOf(missing.body)).toBe('ADHA_SLOT_REQUIRED');
    const same = await reschedule({
      date: EID,
      slotId: slotId(EID, '07:00'),
    }).expect(409);
    expect(codeOf(same.body)).toBe('RESCHEDULE_SAME_DAY');
    const notSeason = await reschedule({
      date: '2027-05-19',
      slotId: slotId(EID, '13:00'),
    }).expect(409);
    expect(notSeason.body).toMatchObject({
      code: 'DAY_NOT_AVAILABLE',
      details: { reason: 'NOT_SEASON_DAY' },
    });

    await reschedule({ date: EID, slotId: slotId(EID, '13:00') }).expect(200);

    expect(await remaining(vendor, EID, '07:00')).toBe(2);
    expect(await remaining(vendor, EID, '13:00')).toBe(4);
    expect(await bookedRaw(vendor, EID, '07:00')).toBe(0);
    expect(await bookedRaw(vendor, EID, '13:00')).toBe(1);
    expect(await orderOf(user, order.id)).toMatchObject({
      fulfilmentDate: EID,
      window: { start: '13:00', end: '17:00' },
      adha: { slotId: slotId(EID, '13:00'), slotStart: '13:00' },
    });
  });

  it('refuses a reschedule to a day whose cuts exclude the order’s, as checkout (ADH-F3)', async () => {
    const vendor = await adhaVendor('reschedule-cut');
    // Fridge is cut on Eid only; TASHREEQ_1 (delivery) does not allow it.
    const user = await booked('reschedule-cut', vendor, EID, '07:00', {
      method: 'delivery',
      cut: fridge,
    });
    const order = await paidOrder(user);
    await moveOrder(vendor.owner, order.id, 'preparing');
    await moveOrder(vendor.owner, order.id, 'ready');

    const res = await catalog.http
      .post(`/v1/admin/orders/${order.id}/reschedule`)
      .set(...bearer(admin))
      .send({ date: TASHREEQ_1, slotId: slotId(TASHREEQ_1, '08:00') })
      .expect(422);

    expect(res.body).toMatchObject({
      code: 'ADHA_CUT_NOT_ALLOWED',
      details: { date: TASHREEQ_1 },
    });
    expect(await bookedRaw(vendor, EID, '07:00')).toBe(1);
    expect(await bookedRaw(vendor, TASHREEQ_1, '08:00')).toBe(0);
    expect(await orderOf(user, order.id)).toMatchObject({
      adha: { slotId: slotId(EID, '07:00') },
    });
  });

  it('refuses a slotId when rescheduling an ordinary delivery (ADHA_SLOT_REQUIRED notAdhaCart)', async () => {
    const vendor = await adhaVendor('reschedule-ordinary');
    const regular = await catalog.published(vendor.owner, admin, options);
    const user = await customer('reschedule-ordinary');
    await add(user, await regularLine(regular)).expect(200);
    const date = await checkout.chooseFulfilment(
      user,
      'delivery',
      'first',
      undefined,
      INSIDE,
    );
    const placed = await place(user, { paymentMethod: 'cod' }).expect(201);
    const { order } = placed.body as PlacedBody;
    for (const to of ['confirmed', 'preparing', 'ready'])
      await moveOrder(vendor.owner, order.id, to);

    const res = await catalog.http
      .post(`/v1/admin/orders/${order.id}/reschedule`)
      .set(...bearer(admin))
      .send({ date, slotId: slotId(EID, '07:00') })
      .expect(422);

    expect(res.body).toMatchObject({
      code: 'ADHA_SLOT_REQUIRED',
      details: { reason: 'notAdhaCart' },
    });
  });

  describe('the board and the export (§5)', () => {
    /** Vendor A: 07:00 full (2 paid), 13:00 at 80% (1 unpaid + 3 paid over two lines); vendor B with nothing. */
    async function bookings() {
      const a = await adhaVendor('board-a');
      const b = await adhaVendor('board-b');
      const pending = await booked('board-pending', a, EID, '13:00');
      const unpaid = (await place(pending).expect(201)).body as PlacedBody;
      const morning = await booked('board-morning', a, EID, '07:00', {
        quantity: 2,
        cut: fridge,
      });
      const paidMorning = await paidOrder(morning, { notes: 'اتصل قبل' });
      const split = await customer('board-split');
      await add(split, adhaLine(a, 1, quarters)).expect(200);
      await add(split, adhaLine(a, 2, fridge, { notes: 'بدون رأس' })).expect(
        200,
      );
      await fulfil(split, {
        method: 'pickup',
        date: EID,
        slotId: slotId(EID, '13:00'),
      }).expect(200);
      const paidSplit = await paidOrder(split);
      return {
        a,
        b,
        orders: [unpaid.order, paidMorning, paidSplit],
        morning,
      };
    }

    const board = (user: TestUser, vendorId?: string) =>
      catalog.http
        .get('/v1/admin/adha-season/board')
        .query(vendorId === undefined ? {} : { vendorId })
        .set(...bearer(user));

    it('counts carcasses per slot, day, meat type and vendor, with percent and status', async () => {
      const { a, b } = await bookings();

      const one = (await board(admin, a.vendorId).expect(200))
        .body as BoardBody;
      expect(one).toMatchObject({
        hijriYear: 1448,
        phase: 'early',
        thresholds: { almostFullPercent: 80 },
        vendorCount: 1,
      });
      expect(one.days.map((day) => day.date)).toEqual([
        EID,
        TASHREEQ_1,
        TASHREEQ_2,
      ]);
      const [eid, first] = one.days;
      expect(eid).toMatchObject({
        label: { ar: 'يوم العيد', en: 'Eid day' },
        hijriDay: 10,
        booked: 6,
        capacity: 7,
        // floor(600 / 7)
        percent: 85,
        status: 'almost_full',
        vendors: [
          {
            vendorId: a.vendorId,
            name: expect.any(String) as string,
            booked: 6,
            capacity: 7,
            percent: 85,
            status: 'almost_full',
          },
        ],
      });
      expect(
        eid?.slots.map(({ id, booked, capacity, percent, status }) => ({
          id,
          booked,
          capacity,
          percent,
          status,
        })),
      ).toEqual([
        {
          id: slotId(EID, '07:00'),
          booked: 2,
          capacity: 2,
          percent: 100,
          status: 'full',
        },
        {
          id: slotId(EID, '13:00'),
          booked: 4,
          capacity: 5,
          percent: 80,
          status: 'almost_full',
        },
      ]);
      for (const [slot, count] of [
        [eid?.slots[0], 2],
        [eid?.slots[1], 4],
      ] as const)
        expect(slot?.byMeatType).toEqual([
          {
            meatTypeId: options.meatTypeId,
            name: expect.any(Object) as Name,
            count,
          },
        ]);
      expect(first).toMatchObject({
        booked: 0,
        capacity: 3,
        percent: 0,
        status: 'available',
      });

      const all = (await board(admin).expect(200)).body as BoardBody;
      expect(all.vendorCount).toBeGreaterThanOrEqual(2);
      const allEid = all.days.find((day) => day.date === EID);
      expect(allEid?.capacity).toBe(7 * all.vendorCount);
      expect(allEid?.vendors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ vendorId: a.vendorId, booked: 6 }),
          expect.objectContaining({
            vendorId: b.vendorId,
            booked: 0,
            capacity: 7,
            percent: 0,
            status: 'available',
          }),
        ]),
      );
    });

    it('lets orders staff read the board and the export, and refuses settings staff, customers and no token', async () => {
      const orders = await member(['orders']);
      const settings = await member(['settings']);
      const someone = await customer('board-customer');
      const exportOf = (user?: TestUser) => {
        const call = catalog.http.get(
          `/v1/admin/adha-season/days/${EID}/export`,
        );
        return user === undefined ? call : call.set(...bearer(user));
      };

      await board(orders).expect(200);
      await exportOf(orders).expect(200);
      for (const res of [await board(settings), await exportOf(settings)]) {
        expect(res.status).toBe(403);
        expect(res.body).toMatchObject({
          code: 'PERMISSION_DENIED',
          details: { permission: 'orders' },
        });
      }
      for (const res of [await board(someone), await exportOf(someone)]) {
        expect(res.status).toBe(403);
        expect(codeOf(res.body)).toBe('FORBIDDEN');
      }
      for (const res of [
        await catalog.http.get('/v1/admin/adha-season/board'),
        await exportOf(),
      ]) {
        expect(res.status).toBe(401);
        expect(codeOf(res.body)).toBe('UNAUTHORIZED');
      }

      // A deactivated staff member (the staff route takes the user id) is signed out.
      const leaving = await member(['orders']);
      await board(leaving).expect(200);
      await catalog.http
        .patch(`/v1/admin/staff/${leaving.userId}`)
        .set(...bearer(admin))
        .send({ isActive: false })
        .expect(200);
      for (const res of [await board(leaving), await exportOf(leaving)]) {
        expect(res.status).toBe(401);
        expect(codeOf(res.body)).toBe('UNAUTHORIZED');
      }
    });

    it('exports one row per order line, sorted by slot then order number, in AR and EN', async () => {
      const { a, orders, morning } = await bookings();
      const [unpaid, paidMorning, paidSplit] = orders;
      const exportOf = (query: Record<string, string>) =>
        catalog.http
          .get(`/v1/admin/adha-season/days/${EID}/export`)
          .query(query)
          .set(...bearer(admin));

      const ar = (await exportOf({ vendorId: a.vendorId }).expect(200))
        .body as { fileName: string; content: string };
      expect(Object.keys(ar).sort()).toEqual(['content', 'fileName']);
      expect(ar.fileName).toBe(
        `jazlah-adha-${EID}-${a.vendorId.slice(0, 8)}.csv`,
      );
      const rows = csvRows(ar.content);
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
      const body = rows.slice(1);
      const arCol = (name: string) => (rows[0] ?? []).indexOf(name);
      expect(body).toHaveLength(4);
      expect(body.map((row) => row[0])).toEqual([
        paidMorning.number,
        unpaid.number,
        paidSplit.number,
        paidSplit.number,
      ]);
      expect(body[0]).toEqual([
        paidMorning.number,
        'عبدالله الحربي',
        `0${morning.phone.slice('+966'.length)}`, // local, no formula escape (QA P-9)
        'نعيمي',
        expect.any(String) as string,
        '2',
        expect.any(String) as string,
        'استلام',
        '07:00–11:00',
        'استلام من المتجر',
        'اتصل قبل',
        'مدفوع',
      ]);
      expect(body[1]?.[arCol('حالة الدفع')]).toBe('بانتظار الدفع');
      expect(body[1]?.[arCol('الفترة')]).toBe('13:00–17:00');
      expect(
        body
          .slice(2)
          .map((row) => [
            row[arCol('الكمية')],
            row[arCol('ملاحظات')],
            row[arCol('حالة الدفع')],
          ])
          .sort(),
      ).toEqual([
        ['1', '', 'مدفوع'],
        ['2', 'بدون رأس', 'مدفوع'],
      ]);

      const en = (
        await exportOf({
          vendorId: a.vendorId,
          lang: 'en',
          format: 'csv',
        }).expect(200)
      ).body as { content: string };
      const enRows = csvRows(en.content);
      expect(enRows[0]).toEqual([
        'Order number',
        'Customer',
        'Phone',
        'Product',
        'Size',
        'Quantity',
        'Cutting',
        'Method',
        'Slot',
        'Address',
        'Notes',
        'Payment status',
      ]);
      const enCol = (name: string) => (enRows[0] ?? []).indexOf(name);
      const enFirst = enRows[1] ?? [];
      expect(
        ['Product', 'Method', 'Address', 'Payment status'].map(
          (name) => enFirst[enCol(name)],
        ),
      ).toEqual(['Naeemi', 'Pickup', 'Store pickup', 'Paid']);
      expect(enRows[2]?.[enCol('Payment status')]).toBe('Awaiting payment');

      const all = (await exportOf({}).expect(200)).body as {
        fileName: string;
        content: string;
      };
      expect(all.fileName).toBe(`jazlah-adha-${EID}.csv`);
      const allRows = csvRows(all.content);
      expect(allRows[0]?.[1]).toBe('المتجر');
      expect(allRows[0]).toHaveLength(13);
      expect(
        allRows.filter((row) =>
          [unpaid.number, paidMorning.number, paidSplit.number].includes(
            row[0] ?? '',
          ),
        ),
      ).toHaveLength(4);

      const notSeason = await catalog.http
        .get('/v1/admin/adha-season/days/2027-05-19/export')
        .set(...bearer(admin))
        .expect(404);
      expect(codeOf(notSeason.body)).toBe('NOT_FOUND');
      const refused: Record<string, string>[] = [
        { format: 'pdf' },
        { lang: 'fr' },
      ];
      for (const query of refused) await exportOf(query).expect(400);
    });
  });

  it('reconciles money case B to the halala: order, payments, refunds, wallet and the admin timeline (§6)', async () => {
    const vendor = await adhaVendor('money-b');
    const user = await booked('money-b', vendor, EID, '13:00', {
      quantity: 2,
      cut: fridge,
    });
    await credit(user, 50_000);

    const placed = await place(user, {
      paymentMethod: 'mada',
      walletAmountHalalas: 50_000,
    }).expect(201);
    const { order, payment } = placed.body as PlacedBody;
    expect(order).toMatchObject({
      orderType: 'adha',
      subtotalHalalas: 333_000,
      deliveryFeeHalalas: 0,
      totalHalalas: 333_000,
      vatHalalas: 43_435,
    });
    expect(payment?.amountHalalas).toBe(283_000);
    expect(await remaining(vendor, EID, '13:00')).toBe(3);
    if (payment === null) throw new Error('Missing card payment');
    await capture(payment.id);
    expect((await orderOf(user, order.id)).status).toBe('confirmed');

    const cancelled = await customerCancel(user, order.id, 'card').expect(200);
    const refunds = (cancelled.body as OrderBody).refunds;
    expect(
      refunds
        .map((refund) => [refund.destination, refund.amountHalalas])
        .sort(),
    ).toEqual([
      ['original', 283_000],
      ['wallet', 50_000],
    ]);
    await app.get(SendCardRefundsUseCase).execute(50);
    await app.get(SendCardRefundsUseCase).execute(50);

    expect(await remaining(vendor, EID, '13:00')).toBe(5);
    const wallet = await catalog.http
      .get('/v1/customer/wallet')
      .set(...bearer(user))
      .expect(200);
    expect((wallet.body as { balanceHalalas: number }).balanceHalalas).toBe(
      50_000,
    );
    const movements = await prisma.walletTransaction.findMany({
      where: { wallet: { userId: user.userId } },
      select: { kind: true, amountHalalas: true },
    });
    expect(
      movements.map((row) => [row.kind, Number(row.amountHalalas)]).sort(),
    ).toEqual([
      ['admin_credit', 50_000],
      ['order_payment', -50_000],
      ['order_refund', 50_000],
    ]);
    const ledger = await prisma.paymentLedgerEntry.findMany({
      where: { paymentId: payment.id },
      select: { kind: true, amountHalalas: true },
    });
    expect(
      ledger.map((row) => [row.kind, Number(row.amountHalalas)]).sort(),
    ).toEqual([
      ['capture', 283_000],
      ['refund', 283_000],
    ]);

    const detail = await catalog.http
      .get(`/v1/admin/orders/${order.id}`)
      .set(...bearer(admin))
      .expect(200);
    const timeline = (
      detail.body as {
        timeline: {
          kind: string;
          labelEn: string;
          amountHalalas: number | null;
        }[];
      }
    ).timeline;
    expect(
      timeline
        .filter(({ kind }) => kind !== 'status_changed')
        .map(({ kind, labelEn, amountHalalas }) => [
          kind,
          labelEn,
          amountHalalas,
        ])
        .sort(),
    ).toEqual(
      [
        ['wallet_paid', 'Paid from the wallet', 50_000],
        ['payment_captured', 'Paid (mada card)', 283_000],
        ['refund_created', 'Refund to the card (succeeded)', 283_000],
        ['refund_created', 'Refund to the wallet (succeeded)', 50_000],
      ].sort(),
    );
  });
});
