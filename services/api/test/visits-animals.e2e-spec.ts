import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import request from 'supertest';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { paymentsConfig } from '@config/payments.config';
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
import { OccasionOrderEventsProcessor } from '@modules/occasions/occasion-order-events.processor';
import { ExpireOrderUseCase } from '@modules/orders';
import { CreatePlatformVendorUseCase } from '@modules/vendors';
import { ActOnVendorVisitBookingUseCase } from '@modules/visits/application/act-on-vendor-visit-booking.use-case';
import { ExpireOccasionQuotesUseCase } from '@modules/occasions/application/expire-occasion-quotes.use-case';
import { ExpireAnimalDepositsUseCase } from '@modules/visits/application/expire-animal-deposits.use-case';
import { RegisterReservedAnimalUseCase } from '@modules/visits/application/register-reserved-animal.use-case';
import { SendAnimalDepositRefundsUseCase } from '@modules/visits/application/send-animal-deposit-refunds.use-case';
import { VisitsAnimalOrderEventsProcessor } from '@modules/visits/visits-animal-order-events.processor';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { waitForWorkerEvent } from './support/wait-for-worker-event';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Animal = {
  id: string;
  number: string;
  status: string;
  bookingId: string;
  tagNumber: string;
  agreedPriceHalalas: number;
  depositHalalas: number;
  visitFeeCreditHalalas: number;
  remainingBeforeFeesHalalas: number;
  depositDueAt: string | null;
  depositPayment: { id: string; status: string; amountHalalas: number } | null;
  depositPaidWith: string | null;
  paymentPending: boolean;
  refundStatus: string | null;
  paymentMethods: { totalHalalas: number } | null;
  order: { id: string; status: string } | null;
  occasionRequestId: string | null;
  cancelReason: string | null;
  cancelNote: string | null;
  slaughteredAt?: string | null;
  allowedActions: string[];
  vendorAllowedActions?: string[];
  customer?: { id: string };
};
type Order = {
  id: string;
  status: string;
  orderType?: string;
  source: string;
  reservedAnimalId: string | null;
  depositHalalas: number;
  visitFeeCreditHalalas: number;
  subtotalHalalas: number;
  deliveryFeeHalalas: number;
  totalHalalas: number;
  vatHalalas: number;
  items: { quantity: number; unitPriceHalalas: number }[];
};
type Scheduled = {
  order: Order;
  payment: { id: string; status: string; amountHalalas: number } | null;
};
type Occasion = {
  id: string;
  number: string;
  status: string;
  quotedHalalas: number | null;
  linkedAnimal: { id: string; prepaidHalalas: number } | null;
  prepaidHalalas: number;
  depositDueHalalas: number | null;
  balanceDueHalalas: number | null;
};

const HOUR = 3_600_000;
const FEE = 5_000;
const DELIVERY_FEE = 2_500;
const VACUUM = 1_500;
/** A square no other suite draws a zone in. */
const ZONE = {
  type: 'Polygon',
  coordinates: [
    [
      [64.5, 28.5],
      [64.7, 28.5],
      [64.7, 28.7],
      [64.5, 28.7],
      [64.5, 28.5],
    ],
  ],
};
const INSIDE = { latitude: 28.6, longitude: 64.6 };
const WINDOWS = [{ start: '12:00', end: '14:00' }];

/**
 * Reserved animals end to end (VIS-API-2 #167, docs/contracts/v11-part5/animals.md §12):
 * register → deposit (the fake provider's webhook) → schedule with the §4.3 numbers, the
 * order views (B7), idempotent scheduling, the order's expiry giving the animal back, the
 * A1 credit cap, a remaining of 0, both cancels and their refunds, the expiry job, the
 * flag, ownership, VISITS_NOT_ENABLED, and linking a platform animal to an occasion
 * (§4.4, C10). The jobs run by calling their use cases with the suite's clock; only the
 * animal order-events worker runs. Writes the `visits`, `wallet`, `occasions` and
 * `cancellation` flags, the delivery fee, the occasion and visit settings and the platform
 * vendor's visit fields (all restored afterwards), so it runs in the serial phase.
 */
describe('Reserved animals (e2e)', () => {
  const clock = new TestClock();
  const fake = new FakePaymentProvider();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let catalog: CatalogJourney;
  let options: CatalogOptions;
  let admin: TestUser;
  let owner: TestUser;
  let otherOwner: TestUser;
  let vendorId: string;
  let otherVendorId: string;
  let platformId: string;
  let customer: TestUser;
  let other: TestUser;
  let host: TestUser;
  let productId: string;
  let sizeId: string;
  let platformProduct: { productId: string; sizeId: string };
  let platformOther: { productId: string; sizeId: string };
  let addressId: string;
  let hostAddressId: string;
  let zoneId: string;
  let aqiqahId: string;
  let today: string;
  let eventDay: string;
  /** A checked-in booking whose credit an animal took in beforeAll: later animals from it get 0. */
  let spentBookingId: string;
  let nextDay = 2;
  let tags = 0;
  const platformDates: string[] = [];
  const platformBookingIds: string[] = [];
  let savedOperations:
    | Awaited<
        ReturnType<PrismaService['operationsSettings']['findUniqueOrThrow']>
      >
    | undefined;
  let savedOccasionSettings:
    | Awaited<
        ReturnType<PrismaService['occasionSettings']['findUniqueOrThrow']>
      >
    | undefined;
  let savedVisitSettings:
    | Awaited<ReturnType<PrismaService['visitSettings']['findFirstOrThrow']>>
    | undefined;
  let savedPlatform: {
    visitsEnabled: boolean;
    visitFeeHalalas: number;
    feeCreditAvailable: boolean;
    farmLatitude: number | null;
    farmLongitude: number | null;
    farmAddress: string | null;
  } | null = null;
  let savedEventDayBooking: { carcasses: number } | null = null;

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const resetClock = () => clock.set(new Date());
  const tag = () => `E2E-${process.pid % 1000}-${++tags}`;
  const setFlags = (flags: Record<string, boolean>) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || ${JSON.stringify(flags)}::jsonb
    WHERE "singleton"`;
  const ALL_ON = {
    visits: true,
    wallet: true,
    occasions: true,
    cancellation: true,
  };

  /** A fresh day with one 10:00–12:00 slot at `vendor`. */
  async function openDay(vendor: string): Promise<string> {
    const date = RiyadhCalendar.addDays(today, nextDay++);
    if (vendor === platformId) platformDates.push(date);
    await prisma.vendorVisitOverride.create({
      data: {
        vendorId: vendor,
        date: new Date(`${date}T00:00:00.000Z`),
        closed: false,
        slots: [{ start: '10:00', end: '12:00', capacity: 6 }],
      },
    });
    return date;
  }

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

  async function credit(user: TestUser, halalas: number): Promise<void> {
    await http()
      .post(`/v1/admin/customers/${user.userId}/wallet/adjustments`)
      .set('Authorization', as(admin))
      .set('Idempotency-Key', randomUUID())
      .send({ type: 'credit', amountHalalas: halalas, reason: 'رصيد تجربة' })
      .expect(201);
  }

  /**
   * A checked-in visit of `user` at `vendor`: paid by card (the fee becomes the credit)
   * when the vendor charges one; checked in by `by` over HTTP, or by the use case.
   */
  async function visited(
    vendor: string,
    by: TestUser | null,
    user: TestUser = customer,
  ): Promise<string> {
    const date = await openDay(vendor);
    const paid = vendor !== otherVendorId;
    const booked = await http()
      .post('/v1/customer/visits')
      .set('Authorization', as(user))
      .set('Idempotency-Key', randomUUID())
      .send({
        vendorId: vendor,
        date,
        start: '10:00',
        visitors: 2,
        ...(paid ? { method: 'card' } : {}),
      })
      .expect(201);
    const booking = booked.body as {
      id: string;
      payment: { id: string } | null;
    };
    if (vendor === platformId) platformBookingIds.push(booking.id);
    if (paid) await capture(booking.payment?.id ?? '');
    clock.set(new Date(`${date}T07:00:00.000Z`));
    try {
      if (by === null)
        await app
          .get(ActOnVendorVisitBookingUseCase)
          .execute(vendor, booking.id, 'check_in');
      else
        await http()
          .post(`/v1/vendor/visits/${booking.id}/check-in`)
          .set('Authorization', as(by))
          .send({})
          .expect(200);
    } finally {
      resetClock();
    }
    return booking.id;
  }

  const register = (
    bookingId: string,
    body: Record<string, unknown> = {},
    by: TestUser = owner,
  ) =>
    http()
      .post(`/v1/vendor/visits/${bookingId}/animals`)
      .set('Authorization', as(by))
      .send({
        productId,
        sizeId,
        tagNumber: tag(),
        weightKg: 38.5,
        ageMonths: 14,
        agreedPriceHalalas: 210_000,
        depositHalalas: 50_000,
        ...body,
      });
  const registered = async (
    bookingId: string,
    body: Record<string, unknown> = {},
  ) => (await register(bookingId, body).expect(201)).body as Animal;
  /** A platform animal (D7), registered through the use case: no vendor login. */
  async function platformAnimal(
    bookingId: string,
    agreed: number,
    deposit: number,
  ): Promise<string> {
    const view = await app.get(RegisterReservedAnimalUseCase).execute({
      vendorId: platformId,
      userId: admin.userId,
      bookingId,
      productId: platformProduct.productId,
      sizeId: platformProduct.sizeId,
      tagNumber: tag(),
      weightKg: null,
      ageMonths: null,
      photoMediaId: null,
      agreedPriceHalalas: agreed,
      depositHalalas: deposit,
    });
    return view.animal.id;
  }

  const mine = async (id: string, user: TestUser = customer) =>
    (
      await http()
        .get(`/v1/customer/animals/${id}`)
        .set('Authorization', as(user))
        .expect(200)
    ).body as Animal;
  const vendorView = async (id: string, by: TestUser = owner) =>
    (
      await http()
        .get(`/v1/vendor/animals/${id}`)
        .set('Authorization', as(by))
        .expect(200)
    ).body as Animal;
  const payDeposit = (
    id: string,
    method: string,
    key: string = randomUUID(),
    user: TestUser = customer,
  ) =>
    http()
      .post(`/v1/customer/animals/${id}/pay-deposit`)
      .set('Authorization', as(user))
      .set('Idempotency-Key', key)
      .send({ method, channel: 'app', locale: 'ar' });
  const cancelMine = (id: string, user: TestUser = customer) =>
    http()
      .post(`/v1/customer/animals/${id}/cancel`)
      .set('Authorization', as(user))
      .send({});
  const cancelByVendor = (id: string, by: TestUser = owner) =>
    http()
      .post(`/v1/vendor/animals/${id}/cancel`)
      .set('Authorization', as(by))
      .send({ note: 'الحيوان مرض' });
  const days = (id: string, method: 'delivery' | 'pickup') =>
    http()
      .get(
        `/v1/customer/animals/${id}/days?method=${method}${method === 'delivery' ? `&deliveryAddressId=${addressId}` : ''}`,
      )
      .set('Authorization', as(customer));
  async function firstDay(
    id: string,
    method: 'delivery' | 'pickup',
  ): Promise<string> {
    const res = await days(id, method).expect(200);
    const day = (
      res.body as { items: { date: string; isAvailable: boolean }[] }
    ).items.find((item) => item.isAvailable);
    if (day === undefined) throw new Error('No day available');
    return day.date;
  }
  const choice = (
    date: string,
    method: 'delivery' | 'pickup' = 'delivery',
    packaging = 'vacuum',
  ) => ({
    fulfilment:
      method === 'delivery' ? { method, addressId, date } : { method, date },
    cuttingStyleId: options.cuttingStyleId,
    packaging,
    exclusionItemIds: [options.exclusionItemId],
    notes: null,
  });
  const quote = (id: string, body: object) =>
    http()
      .post(`/v1/customer/animals/${id}/quote`)
      .set('Authorization', as(customer))
      .send(body);
  const schedule = (
    id: string,
    body: object,
    key: string = randomUUID(),
    paymentMethod = 'mada',
  ) =>
    http()
      .post(`/v1/customer/animals/${id}/schedule`)
      .set('Authorization', as(customer))
      .set('Idempotency-Key', key)
      .send({ ...body, paymentMethod, channel: 'app', locale: 'ar' });
  const noticesOf = async (animalId: string) =>
    (
      await prisma.outboxEvent.findMany({
        where: {
          topic: 'notifications.transactional',
          payload: { path: ['reservedAnimalId'], equals: animalId },
        },
        orderBy: { createdAt: 'asc' },
      })
    ).map((row) => (row.payload as { kind: string }).kind);
  /** A deposit-paid animal of the farm vendor without a credit: deposit 0 from the spent booking. */
  const paidUp = async (agreed = 210_000) =>
    registered(spentBookingId, {
      agreedPriceHalalas: agreed,
      depositHalalas: 0,
    });

  // Occasions (§4.4), for `host`.
  const occasionBody = (
    line: { productId: string; sizeId: string },
    notes: string | null,
  ) => ({
    typeId: aqiqahId,
    hostName: 'أبو خالد',
    guestCount: 40,
    eventDate: eventDay,
    window: WINDOWS[0],
    fulfilment: 'delivery',
    addressId: hostAddressId,
    locationNote: null,
    notes,
    lines: [
      {
        ...line,
        quantity: 1,
        cuttingStyleId: options.cuttingStyleId,
        packaging: 'vacuum',
        exclusionItemIds: [],
        cookDishId: null,
      },
    ],
  });
  const newOccasion = async (
    line: { productId: string; sizeId: string },
    notes: string | null,
  ) =>
    (
      await http()
        .post('/v1/customer/occasions')
        .set('Authorization', as(host))
        .set('Idempotency-Key', randomUUID())
        .send(occasionBody(line, notes))
        .expect(201)
    ).body as Occasion;
  const occasion = async (id: string) =>
    (
      await http()
        .get(`/v1/customer/occasions/${id}`)
        .set('Authorization', as(host))
        .expect(200)
    ).body as Occasion;
  const link = (animalId: string, occasionRequestId: string) =>
    http()
      .post(`/v1/customer/animals/${animalId}/link-occasion`)
      .set('Authorization', as(host))
      .send({ occasionRequestId });
  const cancelOccasion = (id: string) =>
    http()
      .post(`/v1/customer/occasions/${id}/cancel`)
      .set('Authorization', as(host))
      .set('Idempotency-Key', randomUUID())
      .send({ reason: 'تغيّر موعد المناسبة' })
      .expect(200);

  async function adminProduct(
    overrides: Record<string, unknown>,
  ): Promise<{ productId: string; sizeId: string }> {
    const image = await catalog.image(admin, 'admin');
    const res = await http()
      .post('/v1/admin/products')
      .set('Authorization', as(admin))
      .send(catalog.body(options, [image], overrides))
      .expect(201);
    const id = (res.body as { id: string }).id;
    catalog.rememberProduct(id);
    await http()
      .post(`/v1/admin/products/${id}/publish`)
      .set('Authorization', as(admin))
      .expect(200);
    return { productId: id, sizeId: await sizeOf(id) };
  }
  async function sizeOf(id: string): Promise<string> {
    const product = await http().get(`/v1/public/products/${id}`).expect(200);
    const size = (product.body as { sizes: { id: string }[] }).sizes[0]?.id;
    if (size === undefined) throw new Error('Missing size');
    return size;
  }
  async function namedWithAddress(label: string): Promise<{
    user: TestUser;
    addressId: string;
  }> {
    const user = await journey.customer(label);
    await http()
      .patch('/v1/customer/profile')
      .set('Authorization', as(user))
      .send({ fullName: 'عبدالله الحربي' })
      .expect(200);
    const res = await http()
      .post('/v1/customer/addresses')
      .set('Authorization', as(user))
      .send({ label: 'البيت', location: INSIDE, city: 'الرياض' })
      .expect(201);
    return { user, addressId: (res.body as { id: string }).id };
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
      workers: [VisitsAnimalOrderEventsProcessor, OccasionOrderEventsProcessor],
    });
    prisma = app.get(PrismaService);
    clock.keepClearOfDayChanges(2);
    today = RiyadhCalendar.dateOf(clock.now());
    eventDay = RiyadhCalendar.addDays(today, 6);
    journey = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, journey);
    ({ vendorId, owner, admin } = await journey.approvedVendor('animals-a'));
    ({ vendorId: otherVendorId, owner: otherOwner } =
      await journey.approvedVendor('animals-b'));
    options = await catalog.options(admin);
    await catalog.markWholeAnimal(admin, options.categoryId);
    const packagings = [
      { packaging: 'vacuum', extraPriceHalalas: VACUUM },
      { packaging: 'bags', extraPriceHalalas: 0 },
    ];
    const cuttings = [
      { cuttingStyleId: options.cuttingStyleId, extraPriceHalalas: 5_000 },
    ];
    productId = await catalog.published(owner, admin, options, {
      packagings,
      cuttings,
    });
    sizeId = await sizeOf(productId);

    await app.get(CreatePlatformVendorUseCase).execute();
    const platform = await prisma.vendor.findFirstOrThrow({
      where: { isPlatform: true },
    });
    platformId = platform.id;
    savedPlatform = {
      visitsEnabled: platform.visitsEnabled,
      visitFeeHalalas: platform.visitFeeHalalas,
      feeCreditAvailable: platform.feeCreditAvailable,
      farmLatitude: platform.farmLatitude,
      farmLongitude: platform.farmLongitude,
      farmAddress: platform.farmAddress,
    };
    platformProduct = await adminProduct({
      name: { ar: 'خروف نعيمي', en: 'Naemi lamb' },
      packagings,
      cuttings,
    });
    platformOther = await adminProduct({
      name: { ar: 'حري', en: 'Harri' },
      packagings,
      cuttings,
    });

    const zone = await http()
      .post('/v1/admin/coverage-zones')
      .set('Authorization', as(admin))
      .send({
        name: { ar: 'منطقة المواشي', en: 'Animals test zone' },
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
    savedVisitSettings = await prisma.visitSettings.findFirstOrThrow({
      where: { singleton: true },
    });
    savedEventDayBooking = await prisma.occasionDayBooking.findUnique({
      where: { date: new Date(`${eventDay}T00:00:00.000Z`) },
    });
    const cutoffs = savedOperations.cutoffs as Record<string, unknown>;
    await prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        deliveryFeeHalalas: DELIVERY_FEE,
        bookingHorizonDays: 30,
        isPaused: false,
        cutoffs: { ...cutoffs, occasion: { time: null, leadDays: 3 } },
        closedDays: [],
      },
    });
    await setFlags(ALL_ON);
    await prisma.visitSettings.update({
      where: { id: savedVisitSettings.id },
      data: {
        minLeadMinutes: 0,
        bookingHorizonDays: 60,
        maxVisitorsPerBooking: 6,
        depositPayHours: 48,
      },
    });
    const farm = {
      farmLatitude: 24.7136,
      farmLongitude: 46.6753,
      farmAddress: 'الثمامة',
      visitsEnabled: true,
    };
    await prisma.vendor.update({
      where: { id: vendorId },
      data: { ...farm, visitFeeHalalas: FEE, feeCreditAvailable: true },
    });
    await prisma.vendor.update({
      where: { id: otherVendorId },
      data: { ...farm, visitFeeHalalas: 0 },
    });
    await prisma.vendor.update({
      where: { id: platformId },
      data: { ...farm, visitFeeHalalas: FEE, feeCreditAvailable: true },
    });
    aqiqahId = (
      await prisma.occasionType.findUniqueOrThrow({
        where: { code: 'aqiqah' },
      })
    ).id;
    await http()
      .put('/v1/admin/occasions/settings')
      .set('Authorization', as(admin))
      .send({
        depositPct: 30,
        reviewThresholdCarcasses: 5,
        reviewThresholdHalalas: 1_000_000,
        balanceDueDaysBefore: 1,
        quoteValidityHours: 48,
        carcassesPerDay: 20,
        arrivalWindows: WINDOWS,
        productIds: [platformProduct.productId, platformOther.productId],
      })
      .expect(200);

    ({ user: customer, addressId } =
      await namedWithAddress('animals-customer'));
    ({ user: host, addressId: hostAddressId } =
      await namedWithAddress('animals-host'));
    other = await journey.customer('animals-other');
    spentBookingId = await visited(vendorId, owner);
    const holder = await registered(spentBookingId, { depositHalalas: 0 });
    expect(holder.visitFeeCreditHalalas).toBe(FEE);
  });

  afterEach(async () => {
    resetClock();
    if (prisma !== undefined) await setFlags(ALL_ON);
  });

  afterAll(async () => {
    if (app === undefined) return;
    try {
      try {
        const vendorIds = [vendorId, otherVendorId].filter(
          (id): id is string => id !== undefined,
        );
        const userIds = [customer, other, host]
          .filter((user) => user !== undefined)
          .map((user) => user.userId);
        const animalIds = (
          await prisma.reservedAnimal.findMany({
            where: { userId: { in: userIds } },
            select: { id: true },
          })
        ).map(({ id }) => id);
        const bookingIds = (
          await prisma.visitBooking.findMany({
            where: {
              OR: [
                { vendorId: { in: vendorIds } },
                { id: { in: platformBookingIds } },
              ],
            },
            select: { id: true },
          })
        ).map(({ id }) => id);
        const requestIds = (
          await prisma.occasionRequest.findMany({
            where: { userId: { in: userIds } },
            select: { id: true },
          })
        ).map(({ id }) => id);
        const orderIds = (
          await prisma.order.findMany({
            where: { userId: { in: userIds } },
            select: { id: true },
          })
        ).map(({ id }) => id);
        await prisma.reservedAnimalOrder.deleteMany({
          where: { animalId: { in: animalIds } },
        });
        // Animals, orders and requests point at each other; unlink before deleting.
        await prisma.reservedAnimal.updateMany({
          where: { id: { in: animalIds } },
          data: { orderId: null, occasionRequestId: null },
        });
        await prisma.order.updateMany({
          where: { id: { in: orderIds } },
          data: { occasionRequestId: null },
        });
        await prisma.occasionRequest.updateMany({
          where: { id: { in: requestIds } },
          data: { orderId: null },
        });
        const payment = {
          OR: [
            { orderId: { in: orderIds } },
            { reservedAnimalId: { in: animalIds } },
            { visitBookingId: { in: bookingIds } },
          ],
        };
        const paymentIds = (
          await prisma.payment.findMany({
            where: payment,
            select: { id: true },
          })
        ).map(({ id }) => id);
        // The payment, wallet and vendor ledgers are insert-only in the application; a test removes its own rows.
        await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
        await prisma.orderRefund.deleteMany({
          where: { orderId: { in: orderIds } },
        });
        await prisma.refund.deleteMany({ where: { payment } });
        await prisma.paymentEvent.deleteMany({ where: { payment } });
        await prisma.vendorLedgerEntry.deleteMany({
          where: { orderId: { in: orderIds } },
        });
        await prisma.shipment.deleteMany({
          where: { orderId: { in: orderIds } },
        });
        for (const id of [
          ...animalIds,
          ...bookingIds,
          ...paymentIds,
          ...orderIds,
          ...requestIds,
        ])
          await prisma.outboxEvent.deleteMany({
            where: { sourceKey: { contains: id } },
          });
        for (const userId of userIds)
          await prisma.outboxEvent.deleteMany({
            where: {
              topic: 'notifications.transactional',
              payload: { path: ['userId'], equals: userId },
            },
          });
        await prisma.notification.deleteMany({
          where: {
            OR: [
              { reservedAnimalId: { in: animalIds } },
              { visitBookingId: { in: bookingIds } },
            ],
          },
        });
        await prisma.auditLog.deleteMany({
          where: {
            entityId: {
              in: [
                ...animalIds,
                ...paymentIds,
                ...orderIds,
                ...requestIds,
                ...userIds,
                zoneId,
                ...(savedVisitSettings === undefined
                  ? []
                  : [savedVisitSettings.id]),
              ],
            },
          },
        });
        await prisma.auditLog.deleteMany({
          where: {
            action: { startsWith: 'occasions.' },
            actorId: admin.userId,
          },
        });
        await prisma.payment.deleteMany({ where: payment });
        await prisma.walletTransaction.deleteMany({
          where: { wallet: { userId: { in: userIds } } },
        });
        await prisma.wallet.deleteMany({ where: { userId: { in: userIds } } });
        await prisma.idempotencyKey.deleteMany({
          where: {
            OR: [
              ...userIds.map((id) => ({ key: { startsWith: `${id}:` } })),
              ...orderIds.map((id) => ({ key: { contains: id } })),
            ],
          },
        });
        await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
        await prisma.reservedAnimal.deleteMany({
          where: { id: { in: animalIds } },
        });
        await prisma.occasionRequest.deleteMany({
          where: { id: { in: requestIds } },
        });
        await prisma.visitBooking.deleteMany({
          where: { id: { in: bookingIds } },
        });
        const platformDays = platformDates.map(
          (date) => new Date(`${date}T00:00:00.000Z`),
        );
        await prisma.visitSlotLoad.deleteMany({
          where: {
            OR: [
              { vendorId: { in: vendorIds } },
              { vendorId: platformId, date: { in: platformDays } },
            ],
          },
        });
        await prisma.vendorVisitOverride.deleteMany({
          where: {
            OR: [
              { vendorId: { in: vendorIds } },
              { vendorId: platformId, date: { in: platformDays } },
            ],
          },
        });
        await prisma.dayCapacity.deleteMany({
          where: { vendorId: { in: vendorIds } },
        });
      } finally {
        // Settings are restored even when a row cleanup above fails.
        if (
          savedOperations !== undefined &&
          savedOccasionSettings !== undefined &&
          savedVisitSettings !== undefined
        ) {
          const event = new Date(`${eventDay}T00:00:00.000Z`);
          if (savedEventDayBooking === null)
            await prisma.occasionDayBooking.deleteMany({
              where: { date: event },
            });
          else
            await prisma.occasionDayBooking.update({
              where: { date: event },
              data: { carcasses: savedEventDayBooking.carcasses },
            });
          if (savedPlatform !== null)
            await prisma.vendor.update({
              where: { id: platformId },
              data: savedPlatform,
            });
          const savedOccasion = savedOccasionSettings;
          await prisma.occasionSettings.update({
            where: { singleton: true },
            data: {
              depositPct: savedOccasion.depositPct,
              reviewThresholdCarcasses: savedOccasion.reviewThresholdCarcasses,
              reviewThresholdHalalas: savedOccasion.reviewThresholdHalalas,
              balanceDueDaysBefore: savedOccasion.balanceDueDaysBefore,
              quoteValidityHours: savedOccasion.quoteValidityHours,
              carcassesPerDay: savedOccasion.carcassesPerDay,
              arrivalWindows: savedOccasion.arrivalWindows ?? [],
              productIds: savedOccasion.productIds,
            },
          });
          await prisma.visitSettings.update({
            where: { id: savedVisitSettings.id },
            data: {
              minLeadMinutes: savedVisitSettings.minLeadMinutes,
              bookingHorizonDays: savedVisitSettings.bookingHorizonDays,
              maxVisitorsPerBooking: savedVisitSettings.maxVisitorsPerBooking,
              depositPayHours: savedVisitSettings.depositPayHours,
            },
          });
          await prisma.operationsSettings.update({
            where: { singleton: true },
            data: {
              deliveryFeeHalalas: savedOperations.deliveryFeeHalalas,
              bookingHorizonDays: savedOperations.bookingHorizonDays,
              isPaused: savedOperations.isPaused,
              cutoffs: savedOperations.cutoffs ?? {},
              closedDays: savedOperations.closedDays ?? [],
              features: savedOperations.features ?? {},
            },
          });
        }
      }
      await prisma.coverageZone.deleteMany({ where: { id: zoneId } });
      await catalog.cleanUp();
      await journey.cleanUp();
    } finally {
      for (const name of [
        QUEUE_NAMES.visitsAnimalOrderEvents,
        QUEUE_NAMES.visitsAnimalDepositExpiry,
        QUEUE_NAMES.occasionOrderEvents,
      ])
        await app.get<Queue>(getQueueToken(name)).obliterate({ force: true });
      await app.close();
    }
  });

  it('registers, takes the card deposit by webhook once, and schedules the §4.3 order: 211,500 + 2,500 − 50,000 − 5,000 = 159,000 (B6, B7, one order per key)', async () => {
    const bookingId = await visited(vendorId, owner);
    const created = (await register(bookingId).expect(201)).body as Animal;
    expect(created).toEqual(await vendorView(created.id));
    expect(created).toMatchObject({
      status: 'reserved',
      number: expect.stringMatching(/^AN-\d{6}$/u) as unknown,
      bookingId,
      agreedPriceHalalas: 210_000,
      depositHalalas: 50_000,
      visitFeeCreditHalalas: FEE,
      remainingBeforeFeesHalalas: 155_000,
      vendorAllowedActions: ['cancel'],
      customer: { id: customer.userId },
    });
    expect(await noticesOf(created.id)).toEqual(['animal_registered']);
    const reserved = await mine(created.id);
    expect(reserved).toMatchObject({
      allowedActions: ['pay_deposit', 'cancel'],
      paymentMethods: { totalHalalas: 50_000 },
      depositPayment: null,
    });

    // B6: the days answer while reserved; the other schedule steps don't.
    await days(created.id, 'delivery').expect(200);
    const date = await firstDay(created.id, 'delivery');
    for (const refused of [
      http()
        .get(`/v1/customer/animals/${created.id}/options`)
        .set('Authorization', as(customer)),
      quote(created.id, choice(date)),
      schedule(created.id, choice(date)),
    ])
      expect((await refused.expect(409)).body).toMatchObject({
        code: 'ANIMAL_STATUS_CONFLICT',
      });

    const paying = (await payDeposit(created.id, 'mada').expect(200)).body as {
      animal: Animal;
      payment: { id: string; status: string; amountHalalas: number };
    };
    expect(paying.payment).toMatchObject({
      status: 'initiated',
      amountHalalas: 50_000,
    });
    expect(paying.animal).toMatchObject({
      status: 'reserved',
      paymentPending: true,
    });
    expect(paying.animal).toEqual(await mine(created.id));
    await capture(paying.payment.id);
    await capture(paying.payment.id);
    const paid = await mine(created.id);
    expect(paid).toMatchObject({
      status: 'deposit_paid',
      depositPaidWith: 'mada',
      paymentPending: false,
      paymentMethods: null,
      allowedActions: ['schedule', 'cancel'],
    });
    expect(
      await prisma.paymentLedgerEntry.count({
        where: { paymentId: paying.payment.id },
      }),
    ).toBe(1);

    const opts = (
      await http()
        .get(`/v1/customer/animals/${created.id}/options`)
        .set('Authorization', as(customer))
        .expect(200)
    ).body as { packagings: { packaging: string; priceHalalas: number }[] };
    expect(opts.packagings).toContainEqual(
      expect.objectContaining({ packaging: 'vacuum', priceHalalas: VACUUM }),
    );
    const priced = (await quote(created.id, choice(date)).expect(200))
      .body as Record<string, unknown>;
    expect(priced).toMatchObject({
      agreedPriceHalalas: 210_000,
      packagingHalalas: VACUUM,
      deliveryFeeHalalas: DELIVERY_FEE,
      depositHalalas: 50_000,
      visitFeeCreditHalalas: FEE,
      totalHalalas: 159_000,
      vatHalalas: 27_913,
      isAvailable: true,
      reason: null,
    });

    const capacityBefore =
      (
        await prisma.dayCapacity.findUnique({
          where: {
            vendorId_date: { vendorId, date: new Date(`${date}T00:00:00Z`) },
          },
        })
      )?.carcassesBooked ?? 0;
    // Two keys at once: one order; the other finds the animal scheduled.
    const keys = [randomUUID(), randomUUID()];
    const both = await Promise.all(
      keys.map((key) => schedule(created.id, choice(date), key)),
    );
    expect(both.map((res) => res.status).sort()).toEqual([201, 409]);
    const loserIndex = both.findIndex((res) => res.status === 409);
    expect(both[loserIndex]?.body).toMatchObject({
      code: 'ANIMAL_STATUS_CONFLICT',
    });
    const winnerKey = keys[1 - loserIndex] ?? '';
    const { order, payment } = both[1 - loserIndex]?.body as Scheduled;
    expect(order).toMatchObject({
      status: 'pending_payment',
      source: 'animal',
      reservedAnimalId: created.id,
      subtotalHalalas: 211_500,
      deliveryFeeHalalas: DELIVERY_FEE,
      depositHalalas: 50_000,
      visitFeeCreditHalalas: FEE,
      totalHalalas: 159_000,
      vatHalalas: 27_913,
      items: [{ quantity: 1, unitPriceHalalas: 211_500 }],
    });
    expect(payment).toMatchObject({
      status: 'initiated',
      amountHalalas: 159_000,
    });
    const again = (
      await schedule(created.id, choice(date), winnerKey).expect(201)
    ).body as Scheduled;
    expect(again.order.id).toBe(order.id);
    expect(
      await prisma.order.count({ where: { reservedAnimalId: created.id } }),
    ).toBe(1);
    expect(
      (
        await prisma.dayCapacity.findUnique({
          where: {
            vendorId_date: { vendorId, date: new Date(`${date}T00:00:00Z`) },
          },
        })
      )?.carcassesBooked,
    ).toBe(capacityBefore + 1);

    // B7: the customer's order detail carries the animal's amounts and source.
    const detail = (
      await http()
        .get(`/v1/customer/orders/${order.id}`)
        .set('Authorization', as(customer))
        .expect(200)
    ).body as Order;
    expect(detail).toMatchObject({
      source: 'animal',
      reservedAnimalId: created.id,
      depositHalalas: 50_000,
      visitFeeCreditHalalas: FEE,
      totalHalalas: 159_000,
    });
    expect(await mine(created.id)).toMatchObject({
      status: 'scheduled',
      order: { id: order.id, status: 'pending_payment' },
      allowedActions: [],
    });
  });

  it('gives a deposit of 0 deposit_paid at once, and gives the animal back when its order expires unpaid, to schedule again', async () => {
    const animal = await paidUp();
    expect(animal).toMatchObject({
      status: 'deposit_paid',
      depositDueAt: null,
      visitFeeCreditHalalas: 0,
    });
    expect(await noticesOf(animal.id)).toEqual(['animal_registered']);
    const date = await firstDay(animal.id, 'delivery');
    const first = (await schedule(animal.id, choice(date)).expect(201))
      .body as Scheduled;
    expect(first.order.totalHalalas).toBe(210_000 + VACUUM + DELIVERY_FEE);

    clock.set(new Date(clock.now().getTime() + 16 * 60_000));
    const followed = waitForWorkerEvent(
      app.get(VisitsAnimalOrderEventsProcessor).worker,
      'completed',
      (job) => (job.data as { orderId?: string }).orderId === first.order.id,
    );
    await app.get(ExpireOrderUseCase).execute(first.order.id);
    await followed;
    resetClock();
    expect(await mine(animal.id)).toMatchObject({
      status: 'deposit_paid',
      order: null,
      allowedActions: ['schedule', 'cancel'],
    });
    expect(
      await prisma.reservedAnimalOrder.findMany({
        where: { animalId: animal.id },
        select: { orderId: true },
      }),
    ).toEqual([{ orderId: first.order.id }]);
    const second = (await schedule(animal.id, choice(date)).expect(201))
      .body as Scheduled;
    expect(second.order.id).not.toBe(first.order.id);
    expect((await mine(animal.id)).order?.id).toBe(second.order.id);
  });

  it('gives the animal back once its order is past the payment window, with no order route read: on its views and on schedule (P5A3-2, #1089)', async () => {
    const animal = await paidUp();
    // A day still open at the last schedule (+32 min), so a run just before the carcass
    // cut-off doesn't fail with DAY_NOT_AVAILABLE; a later cut-off leaves it open earlier too.
    clock.set(new Date(clock.now().getTime() + 32 * 60_000));
    const date = await firstDay(animal.id, 'delivery');
    resetClock();
    const first = (await schedule(animal.id, choice(date)).expect(201))
      .body as Scheduled;

    clock.set(new Date(clock.now().getTime() + 16 * 60_000));
    // The queued order-events job still runs after the views released the animal, and changes nothing.
    const followed = waitForWorkerEvent(
      app.get(VisitsAnimalOrderEventsProcessor).worker,
      'completed',
      (job) => (job.data as { orderId?: string }).orderId === first.order.id,
    );
    expect(await mine(animal.id)).toMatchObject({
      status: 'deposit_paid',
      order: null,
      allowedActions: ['schedule', 'cancel'],
    });
    await followed;
    expect(await vendorView(animal.id)).toMatchObject({
      status: 'deposit_paid',
      order: null,
    });
    expect(
      (await prisma.order.findUnique({ where: { id: first.order.id } }))
        ?.status,
    ).toBe('cancelled');

    // Straight to schedule after the window, with no read in between.
    const second = (await schedule(animal.id, choice(date)).expect(201))
      .body as Scheduled;
    clock.set(new Date(clock.now().getTime() + 16 * 60_000));
    const third = (await schedule(animal.id, choice(date)).expect(201))
      .body as Scheduled;
    resetClock();
    expect(third.order.id).not.toBe(second.order.id);
    expect(
      (await prisma.order.findUnique({ where: { id: second.order.id } }))
        ?.status,
    ).toBe('cancelled');
    expect((await mine(animal.id)).order?.id).toBe(third.order.id);
  });

  it('A1: a deposit equal to the agreed price leaves no credit (packaging + delivery), and a credit above agreed − deposit is capped, a remaining of 0 making a confirmed order with no payment that the vendor hands over (#1068)', async () => {
    await credit(customer, 148_000);
    const whole = await registered(await visited(vendorId, owner), {
      agreedPriceHalalas: 100_000,
      depositHalalas: 100_000,
    });
    expect(whole).toMatchObject({
      visitFeeCreditHalalas: 0,
      remainingBeforeFeesHalalas: 0,
    });
    // A card attempt left open, then the wallet: the card attempt is not the deposit (P5A5-1).
    await payDeposit(whole.id, 'card').expect(200);
    const byWallet = (await payDeposit(whole.id, 'wallet').expect(200))
      .body as { animal: Animal; payment: unknown };
    expect(byWallet.payment).toBeNull();
    expect(byWallet.animal).toMatchObject({
      status: 'deposit_paid',
      depositPaidWith: 'wallet',
      depositPayment: null,
    });
    expect((await mine(whole.id)).depositPayment).toBeNull();
    const wholeDay = await firstDay(whole.id, 'delivery');
    const wholeOrder = (await schedule(whole.id, choice(wholeDay)).expect(201))
      .body as Scheduled;
    expect(wholeOrder.order).toMatchObject({
      subtotalHalalas: 100_000 + VACUUM,
      depositHalalas: 100_000,
      visitFeeCreditHalalas: 0,
      totalHalalas: VACUUM + DELIVERY_FEE,
    });

    const capped = await registered(await visited(vendorId, owner), {
      agreedPriceHalalas: 50_000,
      depositHalalas: 48_000,
    });
    expect(capped).toMatchObject({
      visitFeeCreditHalalas: 2_000,
      remainingBeforeFeesHalalas: 0,
    });
    await payDeposit(capped.id, 'wallet').expect(200);
    const pickupDay = await firstDay(capped.id, 'pickup');
    const free = (
      await schedule(capped.id, choice(pickupDay, 'pickup', 'bags')).expect(201)
    ).body as Scheduled;
    expect(free.payment).toBeNull();
    expect(free.order).toMatchObject({
      status: 'confirmed',
      paymentMethod: 'mada',
      totalHalalas: 0,
      deliveryFeeHalalas: 0,
      depositHalalas: 48_000,
      visitFeeCreditHalalas: 2_000,
    });
    // Paid in full by the deposit and credit: the vendor prepares and hands it over.
    for (const to of ['preparing', 'ready', 'collected'])
      await http()
        .post(`/v1/vendor/orders/${free.order.id}/transition`)
        .set('Authorization', as(owner))
        .send(
          to === 'preparing'
            ? { to, slaughteredAt: clock.now().toISOString() }
            : { to },
        )
        .expect(200);
    expect((await mine(capped.id)).status).toBe('slaughtered');
  });

  it('keeps a deposit the customer cancels after paying, refunds a vendor cancel whole to the card or the wallet, and refunds a capture after a cancel', async () => {
    // Customer cancel after a card deposit: forfeited, no refund row.
    const kept = await registered(spentBookingId);
    const keptPay = (await payDeposit(kept.id, 'card').expect(200)).body as {
      payment: { id: string };
    };
    await capture(keptPay.payment.id);
    const cancelled = (await cancelMine(kept.id).expect(200)).body as Animal;
    expect(cancelled).toMatchObject({
      status: 'cancelled',
      cancelReason: 'customer_cancelled',
      refundStatus: null,
      allowedActions: [],
    });
    expect(cancelled).toEqual(await mine(kept.id));
    expect(
      await prisma.refund.count({ where: { paymentId: keptPay.payment.id } }),
    ).toBe(0);
    expect(await noticesOf(kept.id)).toEqual([
      'animal_registered',
      'animal_deposit_paid',
    ]);

    // Vendor cancel after a card deposit: one full refund to the card.
    const byCard = await registered(spentBookingId);
    const cardPay = (await payDeposit(byCard.id, 'mada').expect(200)).body as {
      payment: { id: string };
    };
    await capture(cardPay.payment.id);
    const vendorCancelled = (await cancelByVendor(byCard.id).expect(200))
      .body as Animal;
    expect(vendorCancelled).toEqual(await vendorView(byCard.id));
    expect(vendorCancelled).toMatchObject({
      status: 'cancelled',
      cancelReason: 'vendor_cancelled',
      cancelNote: 'الحيوان مرض',
      vendorAllowedActions: [],
    });
    await app.get(SendAnimalDepositRefundsUseCase).execute();
    await app.get(SendAnimalDepositRefundsUseCase).execute();
    expect((await mine(byCard.id)).refundStatus).toBe('refunded');
    expect(
      await prisma.refund.findMany({
        where: { paymentId: cardPay.payment.id },
        select: { amountHalalas: true },
      }),
    ).toEqual([{ amountHalalas: BigInt(50_000) }]);
    expect(
      await prisma.payment.findUnique({
        where: { id: cardPay.payment.id },
        select: { status: true },
      }),
    ).toEqual({ status: 'refunded' });
    expect(await noticesOf(byCard.id)).toContain('animal_cancelled_by_vendor');

    // Vendor cancel after a wallet deposit: one wallet refund at once.
    await credit(customer, 50_000);
    const byWallet = await registered(spentBookingId);
    await payDeposit(byWallet.id, 'wallet').expect(200);
    expect((await cancelByVendor(byWallet.id).expect(200)).body).toMatchObject({
      refundStatus: 'refunded',
    });
    expect(
      await prisma.walletTransaction.findMany({
        where: { referenceId: byWallet.id },
        select: { kind: true, amountHalalas: true },
        orderBy: { createdAt: 'asc' },
      }),
    ).toEqual([
      { kind: 'animal_deposit_payment', amountHalalas: -50_000 },
      { kind: 'animal_deposit_refund', amountHalalas: 50_000 },
    ]);

    // A capture landing after the customer cancelled: refunded whole, automatically.
    const late = await registered(spentBookingId);
    const latePay = (await payDeposit(late.id, 'mada').expect(200)).body as {
      payment: { id: string };
    };
    await cancelMine(late.id).expect(200);
    await capture(latePay.payment.id);
    await app.get(SendAnimalDepositRefundsUseCase).execute();
    expect((await mine(late.id)).status).toBe('cancelled');
    expect(
      await prisma.payment.findUnique({
        where: { id: latePay.payment.id },
        select: { status: true },
      }),
    ).toEqual({ status: 'refunded' });
    expect(
      await prisma.refund.findMany({
        where: { paymentId: latePay.payment.id },
        select: { amountHalalas: true },
      }),
    ).toEqual([{ amountHalalas: BigInt(50_000) }]);
  });

  it('sends the due-soon notice once, refuses a late deposit, and the job cancels an unpaid animal once (nothing while visits are off)', async () => {
    const animal = await registered(spentBookingId);
    const due = new Date(animal.depositDueAt ?? '').getTime();
    const job = app.get(ExpireAnimalDepositsUseCase);
    clock.set(new Date(due - 5 * HOUR));
    await job.execute();
    await job.execute();
    expect(await noticesOf(animal.id)).toEqual([
      'animal_registered',
      'animal_deposit_due_soon',
    ]);

    clock.set(new Date(due + 60_000));
    expect(
      (await payDeposit(animal.id, 'mada').expect(409)).body,
    ).toMatchObject({ code: 'ANIMAL_DEPOSIT_EXPIRED' });
    await setFlags({ visits: false });
    await job.execute();
    await setFlags({ visits: true });
    expect((await mine(animal.id)).status).toBe('reserved');
    await job.execute();
    await job.execute();
    expect(await mine(animal.id)).toMatchObject({
      status: 'cancelled',
      cancelReason: 'deposit_expired',
      allowedActions: [],
    });
    expect(
      (await noticesOf(animal.id)).filter(
        (kind) => kind === 'animal_deposit_expired',
      ).length,
    ).toBeGreaterThanOrEqual(1);
    const expiredNotices = (await noticesOf(animal.id)).length;
    await job.execute();
    expect(await noticesOf(animal.id)).toHaveLength(expiredNotices);
  });

  it('lists the booking’s animals in the customer, vendor and admin detail (§4.5): [] before any, oldest first, cancelled included, not in the list items', async () => {
    const bookingId = await visited(vendorId, owner);
    const detail = async (path: string, user: TestUser) =>
      (
        await http()
          .get(`/v1/${path}/visits/${bookingId}`)
          .set('Authorization', as(user))
          .expect(200)
      ).body as { animals: unknown[] };
    expect((await detail('customer', customer)).animals).toEqual([]);
    const first = await registered(bookingId);
    const second = await registered(bookingId);
    await cancelByVendor(first.id).expect(200);
    const brief = (animal: Animal, status: string) => ({
      id: animal.id,
      number: animal.number,
      status,
      tagNumber: animal.tagNumber,
      agreedPriceHalalas: 210_000,
    });
    const expected = [brief(first, 'cancelled'), brief(second, 'reserved')];
    expect((await detail('customer', customer)).animals).toEqual(expected);
    expect((await detail('vendor', owner)).animals).toEqual(expected);
    expect((await detail('admin', admin)).animals).toEqual(expected);
    for (const when of ['upcoming', 'past']) {
      const page = (
        await http()
          .get(`/v1/customer/visits?when=${when}`)
          .set('Authorization', as(customer))
          .expect(200)
      ).body as { items: object[] };
      for (const item of page.items) expect(item).not.toHaveProperty('animals');
    }
  });

  it('shows the booking’s fee credit as 0 in every view once an animal took it (P5U-5b)', async () => {
    const bookingId = await visited(vendorId, owner);
    const credit = async (path: string, user: TestUser) =>
      (
        (
          await http()
            .get(`/v1/${path}/visits/${bookingId}`)
            .set('Authorization', as(user))
            .expect(200)
        ).body as { feeCreditHalalas: number }
      ).feeCreditHalalas;
    expect(await credit('customer', customer)).toBeGreaterThan(0);
    const animal = await registered(bookingId);
    expect(animal.visitFeeCreditHalalas).toBeGreaterThan(0);
    for (const [path, user] of [
      ['customer', customer],
      ['vendor', owner],
      ['admin', admin],
    ] as const)
      expect(await credit(path, user)).toBe(0);
    const row = (
      (
        await http()
          .get('/v1/customer/visits?when=past')
          .set('Authorization', as(customer))
          .expect(200)
      ).body as { items: { id: string; feeCreditHalalas: number }[] }
    ).items.find((item) => item.id === bookingId);
    expect(row?.feeCreditHalalas ?? 0).toBe(0);
  });

  it('offers and registers only products of a category marked as whole animals, never minced meat or cuts (P5U-3)', async () => {
    const mincedCategory = await catalog.listItem(admin, 'categories');
    const minced = await catalog.published(owner, admin, {
      ...options,
      categoryId: mincedCategory,
    });
    const mincedSize = await sizeOf(minced);
    const items = (
      (
        await http()
          .get('/v1/vendor/animals/products')
          .set('Authorization', as(owner))
          .expect(200)
      ).body as { items: { id: string }[] }
    ).items.map((item) => item.id);
    expect(items).toContain(productId);
    expect(items).not.toContain(minced);
    expect(
      (
        await register(spentBookingId, {
          productId: minced,
          sizeId: mincedSize,
        }).expect(404)
      ).body,
    ).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('registers only a switched-on product and size, and quotes, schedules and links a deposit-paid animal whose product was switched off since (#1061)', async () => {
    const switchTo = async (product: boolean, size: boolean) => {
      await prisma.product.update({
        where: { id: productId },
        data: { isAvailable: product },
      });
      await prisma.productSize.update({
        where: { id: sizeId },
        data: { isAvailable: size },
      });
    };
    const offered = async () =>
      (
        (
          await http()
            .get('/v1/vendor/animals/products')
            .set('Authorization', as(owner))
            .expect(200)
        ).body as { items: { id: string; sizes: { id: string }[] }[] }
      ).items.find((item) => item.id === productId);
    const animal = await paidUp();
    try {
      await switchTo(true, false);
      expect((await offered())?.sizes.map((s) => s.id) ?? []).not.toContain(
        sizeId,
      );
      expect((await register(spentBookingId).expect(404)).body).toMatchObject({
        code: 'NOT_FOUND',
      });
      await switchTo(false, true);
      expect(await offered()).toBeUndefined();
      expect((await register(spentBookingId).expect(404)).body).toMatchObject({
        code: 'NOT_FOUND',
      });

      // Already set aside: the switch no longer matters (manager, 2026-12-29).
      await switchTo(false, false);
      const date = await firstDay(animal.id, 'delivery');
      const quoted = (await quote(animal.id, choice(date)).expect(200))
        .body as { totalHalalas: number };
      expect(quoted.totalHalalas).toBe(210_000 + VACUUM + DELIVERY_FEE);

      // A product no longer for sale still refuses; the vendor can cancel.
      await prisma.product.update({
        where: { id: productId },
        data: { status: 'draft' },
      });
      expect(
        (await quote(animal.id, choice(date)).expect(409)).body,
      ).toMatchObject({ code: 'PRODUCT_UNAVAILABLE' });
      await prisma.product.update({
        where: { id: productId },
        data: { status: 'published' },
      });

      const scheduled = (await schedule(animal.id, choice(date)).expect(201))
        .body as Scheduled;
      expect(scheduled.order.totalHalalas).toBe(quoted.totalHalalas);
    } finally {
      await prisma.product.update({
        where: { id: productId },
        data: { isAvailable: true, status: 'published' },
      });
      await prisma.productSize.update({
        where: { id: sizeId },
        data: { isAvailable: true },
      });
    }

    // The occasion link reads no availability either.
    const bookingId = await visited(platformId, null, host);
    const platform = await platformAnimal(bookingId, 100_000, 0);
    const open = await newOccasion(platformOther, 'رأس محجوز');
    await prisma.product.update({
      where: { id: platformProduct.productId },
      data: { isAvailable: false },
    });
    try {
      expect((await link(platform, open.id).expect(200)).body).toMatchObject({
        status: 'linked_occasion',
      });
    } finally {
      await prisma.product.update({
        where: { id: platformProduct.productId },
        data: { isAvailable: true },
      });
      await cancelOccasion(open.id);
    }
  });

  it('answers 404 for another customer’s animal and another vendor’s booking or animal, 422 for a deposit above the agreed price, and 403 VISITS_NOT_ENABLED', async () => {
    const animal = await registered(spentBookingId);
    await http()
      .get(`/v1/customer/animals/${animal.id}`)
      .set('Authorization', as(other))
      .expect(404);
    await payDeposit(animal.id, 'mada', randomUUID(), other).expect(404);
    await cancelMine(animal.id, other).expect(404);
    expect(
      (
        await http()
          .get('/v1/customer/animals')
          .set('Authorization', as(other))
          .expect(200)
      ).body,
    ).toMatchObject({ items: [] });
    await register(spentBookingId, {}, otherOwner).expect(404);
    await http()
      .get(`/v1/vendor/animals/${animal.id}`)
      .set('Authorization', as(otherOwner))
      .expect(404);
    await cancelByVendor(animal.id, otherOwner).expect(404);
    expect(
      (
        await register(spentBookingId, {
          agreedPriceHalalas: 10_000,
          depositHalalas: 10_001,
        }).expect(422)
      ).body,
    ).toMatchObject({ code: 'ANIMAL_DEPOSIT_TOO_HIGH' });
    await register(spentBookingId, { agreedPriceHalalas: 0 }).expect(400);
    await http()
      .get('/v1/vendor/animals')
      .set('Authorization', as(customer))
      .expect(403);

    await prisma.vendor.update({
      where: { id: vendorId },
      data: { visitsEnabled: false },
    });
    try {
      const answers: [string, number, string | undefined][] = [];
      for (const [route, call] of [
        ['register', () => register(spentBookingId)],
        [
          'products',
          () =>
            http()
              .get('/v1/vendor/animals/products')
              .set('Authorization', as(owner)),
        ],
        [
          'list',
          () =>
            http().get('/v1/vendor/animals').set('Authorization', as(owner)),
        ],
        [
          'get',
          () =>
            http()
              .get(`/v1/vendor/animals/${animal.id}`)
              .set('Authorization', as(owner)),
        ],
        ['cancel', () => cancelByVendor(animal.id)],
      ] as const) {
        const res = await call();
        answers.push([route, res.status, (res.body as { code?: string }).code]);
      }
      expect(answers.filter(([, status]) => status !== 403)).toEqual([]);
      expect(new Set(answers.map(([, , code]) => code))).toEqual(
        new Set(['VISITS_NOT_ENABLED']),
      );
    } finally {
      await prisma.vendor.update({
        where: { id: vendorId },
        data: { visitsEnabled: true },
      });
    }
  });

  it('answers FEATURE_DISABLED on every animal route while visits are off', async () => {
    const animal = await registered(spentBookingId);
    await setFlags({ visits: false });
    const id = animal.id;
    for (const [method, path, user] of [
      ['get', '/v1/customer/animals', customer],
      ['get', `/v1/customer/animals/${id}`, customer],
      ['post', `/v1/customer/animals/${id}/pay-deposit`, customer],
      ['post', `/v1/customer/animals/${id}/cancel`, customer],
      ['get', `/v1/customer/animals/${id}/days?method=pickup`, customer],
      ['get', `/v1/customer/animals/${id}/options`, customer],
      ['post', `/v1/customer/animals/${id}/quote`, customer],
      ['post', `/v1/customer/animals/${id}/schedule`, customer],
      ['post', `/v1/customer/animals/${id}/link-occasion`, customer],
      ['post', `/v1/vendor/visits/${spentBookingId}/animals`, owner],
      ['get', '/v1/vendor/animals/products', owner],
      ['get', '/v1/vendor/animals', owner],
      ['get', `/v1/vendor/animals/${id}`, owner],
      ['post', `/v1/vendor/animals/${id}/cancel`, owner],
    ] as const) {
      const res = await http()
        [method](path)
        .set('Authorization', as(user))
        .set('Idempotency-Key', randomUUID())
        .send({});
      expect([path, res.status, (res.body as { code?: string }).code]).toEqual([
        path,
        404,
        'FEATURE_DISABLED',
      ]);
    }
  });

  it('links a platform animal to a needs_quote occasion only (D7, A2, C11), quotes the animal as a line of its own (P5U2-1), nets its 55,000 (65,000 due, 280,000 balance), and gives it back when the request is cancelled, unpaid or paid (C10)', async () => {
    const bookingId = await visited(platformId, null, host);
    const animalId = await platformAnimal(bookingId, 210_000, 50_000);
    await credit(host, 50_000);
    await payDeposit(animalId, 'wallet', randomUUID(), host).expect(200);
    expect(await mine(animalId, host)).toMatchObject({
      status: 'deposit_paid',
      visitFeeCreditHalalas: FEE,
      allowedActions: ['schedule', 'cancel'],
    });

    // A quoted request isn't open; a farm animal isn't linkable.
    const quoted = await newOccasion(platformProduct, null);
    expect(quoted.status).toBe('quoted');
    expect((await link(animalId, quoted.id).expect(422)).body).toMatchObject({
      code: 'ANIMAL_NOT_LINKABLE',
      details: { reason: 'occasion_not_open' },
    });
    await cancelOccasion(quoted.id);
    const farmBooking = await visited(otherVendorId, otherOwner, host);
    const farmProduct = await otherVendorProduct();
    const farmAnimal = (
      await register(
        farmBooking,
        { productId: farmProduct, sizeId: otherVendorSize, depositHalalas: 0 },
        otherOwner,
      ).expect(201)
    ).body as Animal;

    // A request without the animal's product: linkable, but its quote refuses.
    const withoutAnimal = await newOccasion(platformOther, 'بدون رأس');
    expect(withoutAnimal.status).toBe('needs_quote');
    expect(
      (await link(farmAnimal.id, withoutAnimal.id).expect(422)).body,
    ).toMatchObject({ details: { reason: 'vendor_not_platform' } });
    expect((await mine(animalId, host)).allowedActions).toEqual([
      'schedule',
      'link_occasion',
      'cancel',
    ]);
    await setFlags({ occasions: false });
    expect((await mine(animalId, host)).allowedActions).toEqual([
      'schedule',
      'cancel',
    ]);
    expect(
      (await link(animalId, withoutAnimal.id).expect(404)).body,
    ).toMatchObject({
      code: 'FEATURE_DISABLED',
      details: { feature: 'occasions' },
    });
    await setFlags({ occasions: true });
    const linked = (await link(animalId, withoutAnimal.id).expect(200))
      .body as Animal;
    expect(linked).toMatchObject({
      status: 'linked_occasion',
      occasionRequestId: withoutAnimal.id,
      allowedActions: [],
    });
    expect(linked).toEqual(await mine(animalId, host));
    expect((await occasion(withoutAnimal.id)).linkedAnimal).toMatchObject({
      id: animalId,
      prepaidHalalas: 55_000,
    });
    const second = await platformAnimal(bookingId, 100_000, 0);
    expect(
      (await link(second, withoutAnimal.id).expect(422)).body,
    ).toMatchObject({ details: { reason: 'occasion_has_animal' } });
    // The quote adds the animal as a line of its own at its agreed price (P5U2-1): the
    // carcass price 10,000 is the customer's line only. 10,000 + 210,000 + 180,000.
    const added = (
      await http()
        .post(`/v1/admin/occasions/${withoutAnimal.id}/quote`)
        .set('Authorization', as(admin))
        .send({
          carcassUnitHalalas: 10_000,
          servicesHalalas: 170_000,
          deliveryHalalas: 10_000,
          note: null,
        })
        .expect(200)
    ).body as Occasion & {
      lines: { unitPriceHalalas: number; reservedAnimalId?: string | null }[];
    };
    expect(added.quotedHalalas).toBe(400_000);
    expect(
      added.lines.map((line) => [line.unitPriceHalalas, line.reservedAnimalId]),
    ).toEqual([
      [10_000, null],
      [210_000, animalId],
    ]);

    // P5A3-1: a change request leaves the animal line out of the estimate reset, and the
    // next quote keeps the line once. Expired, the animal goes back to deposit_paid, the
    // customer asks for a change, and it links to the same request again.
    const requestChange = (id: string) =>
      http()
        .post(`/v1/customer/occasions/${id}/request-change`)
        .set('Authorization', as(host))
        .send({ note: 'نبيها ثلاث' })
        .expect(200);
    const requote = async (id: string) =>
      (
        await http()
          .post(`/v1/admin/occasions/${id}/quote`)
          .set('Authorization', as(admin))
          .send({
            carcassUnitHalalas: 10_000,
            servicesHalalas: 170_000,
            deliveryHalalas: 10_000,
            note: null,
          })
          .expect(200)
      ).body as Occasion & { lines: { reservedAnimalId?: string | null }[] };
    // P5A4-1: until the re-quote the animal line is gone, so total, VAT, breakdown and
    // carcasses all describe the estimate.
    type Reset = Occasion & {
      totalHalalas: number;
      estimateHalalas: number;
      vatHalalas: number;
      carcasses: number;
      lines: { reservedAnimalId?: string | null }[];
      breakdown: { kind: string; amountHalalas: number }[];
    };
    const consistent = (changed: Reset) => {
      expect(changed.status).toBe('needs_quote');
      expect(changed.totalHalalas).toBe(changed.estimateHalalas);
      expect(changed.carcasses).toBe(1);
      expect(changed.lines.map((line) => line.reservedAnimalId)).toEqual([
        null,
      ]);
      const vat = changed.breakdown.filter((entry) => entry.kind === 'vat');
      expect(vat.map((entry) => entry.amountHalalas)).toEqual([
        changed.vatHalalas,
      ]);
      expect(
        changed.breakdown
          .filter((entry) => entry.kind !== 'vat')
          .reduce((sum, entry) => sum + entry.amountHalalas, 0),
      ).toBe(changed.totalHalalas);
    };
    consistent((await requestChange(withoutAnimal.id)).body as Reset);
    consistent((await occasion(withoutAnimal.id)) as Reset);
    // P5U4-3: the admin pricing form and list read the same lines.
    consistent(
      (
        await http()
          .get(`/v1/admin/occasions/${withoutAnimal.id}`)
          .set('Authorization', as(admin))
          .expect(200)
      ).body as Reset,
    );
    const listed = (
      (
        await http()
          .get('/v1/admin/occasions')
          .query({
            status: 'needs_quote',
            q: (await occasion(withoutAnimal.id)).number,
          })
          .set('Authorization', as(admin))
          .expect(200)
      ).body as { items: { id: string; carcasses: number }[] }
    ).items.find((item) => item.id === withoutAnimal.id);
    expect(listed?.carcasses).toBe(1);
    const again = await requote(withoutAnimal.id);
    expect(again.quotedHalalas).toBe(400_000);
    expect(again.lines.map((line) => line.reservedAnimalId)).toEqual([
      null,
      animalId,
    ]);
    await prisma.occasionRequest.update({
      where: { id: withoutAnimal.id },
      data: { quoteExpiresAt: new Date(clock.now().getTime() - 1_000) },
    });
    await app.get(ExpireOccasionQuotesUseCase, { strict: false }).execute();
    expect((await occasion(withoutAnimal.id)).status).toBe('expired');
    expect(await mine(animalId, host)).toMatchObject({
      status: 'deposit_paid',
      occasionRequestId: null,
    });
    consistent((await requestChange(withoutAnimal.id)).body as Reset);
    await link(animalId, withoutAnimal.id).expect(200);
    const relinked = await requote(withoutAnimal.id);
    expect(relinked.quotedHalalas).toBe(400_000);
    expect(relinked.lines.map((line) => line.reservedAnimalId)).toEqual([
      null,
      animalId,
    ]);

    // Cancelled unpaid: the animal is deposit_paid again.
    await cancelOccasion(withoutAnimal.id);
    expect(await mine(animalId, host)).toMatchObject({
      status: 'deposit_paid',
      occasionRequestId: null,
    });

    // §4.4: 400,000 quoted (10,000 + the animal's 210,000 + 180,000), 30% deposit 120,000 − 55,000 prepaid.
    const withAnimal = await newOccasion(platformProduct, 'بدون رأس');
    await link(animalId, withAnimal.id).expect(200);
    const priced = (
      await http()
        .post(`/v1/admin/occasions/${withAnimal.id}/quote`)
        .set('Authorization', as(admin))
        .send({
          carcassUnitHalalas: 10_000,
          servicesHalalas: 170_000,
          deliveryHalalas: 10_000,
          note: 'شامل الذبح والتقطيع',
        })
        .expect(200)
    ).body as Occasion;
    expect(priced).toMatchObject({
      status: 'quoted',
      quotedHalalas: 400_000,
      prepaidHalalas: 55_000,
      depositDueHalalas: 65_000,
      balanceDueHalalas: 280_000,
    });
    await http()
      .post(`/v1/customer/occasions/${withAnimal.id}/accept-quote`)
      .set('Authorization', as(host))
      .expect(200);
    const deposit = (
      await http()
        .post(`/v1/customer/occasions/${withAnimal.id}/pay`)
        .set('Authorization', as(host))
        .set('Idempotency-Key', randomUUID())
        .send({ part: 'deposit', method: 'mada' })
        .expect(200)
    ).body as { payment: { id: string; amountHalalas: number } };
    expect(deposit.payment.amountHalalas).toBe(65_000);
    await capture(deposit.payment.id);
    expect((await occasion(withAnimal.id)).status).toBe('deposit_paid');

    // Cancelled paid, before slaughter: the animal is deposit_paid again.
    await cancelOccasion(withAnimal.id);
    expect(await mine(animalId, host)).toMatchObject({
      status: 'deposit_paid',
      occasionRequestId: null,
      depositHalalas: 50_000,
      visitFeeCreditHalalas: FEE,
    });
  });

  it('follows the occasion order of a linked animal (P5A2-1): slaughtered then delivered stays slaughtered; cancelled after slaughter stays slaughtered, earns the credit and the deposit once and is never scheduled again; cancelled before slaughter goes back to deposit_paid', async () => {
    const animalJobDone = (orderId: string, to: string) =>
      waitForWorkerEvent(
        app.get(VisitsAnimalOrderEventsProcessor).worker,
        'completed',
        (job) => {
          const data = job.data as { orderId?: string; to?: string };
          return data.orderId === orderId && data.to === to;
        },
      );
    const occasionJobDone = (orderId: string) =>
      waitForWorkerEvent(
        app.get(OccasionOrderEventsProcessor).worker,
        'completed',
        (job) => (job.data as { orderId?: string }).orderId === orderId,
      );
    const adminMove = (orderId: string, to: string) =>
      http()
        .post(`/v1/admin/orders/${orderId}/transition`)
        .set('Authorization', as(admin))
        .send({ to })
        .expect(200);
    const adminCancel = (orderId: string) =>
      http()
        .post(`/v1/admin/orders/${orderId}/cancel`)
        .set('Authorization', as(admin))
        .send({ reason: 'تعذّر التسليم', refundTo: 'wallet' })
        .expect(200);
    const slaughter = async (orderId: string) => {
      const done = animalJobDone(orderId, 'preparing');
      await http()
        .post(`/v1/admin/orders/${orderId}/start-preparing`)
        .set('Authorization', as(admin))
        .send({ slaughteredAt: new Date(clock.now().getTime() - 60_000) })
        .expect(200);
      await done;
    };
    /** A deposit-paid platform animal linked to a fully paid occasion: its order id. */
    const linkedAndPaid = async (animalId: string) => {
      const request = await newOccasion(platformProduct, 'بدون رأس');
      await link(animalId, request.id).expect(200);
      await http()
        .post(`/v1/admin/occasions/${request.id}/quote`)
        .set('Authorization', as(admin))
        .send({
          carcassUnitHalalas: 210_000,
          servicesHalalas: 180_000,
          deliveryHalalas: 10_000,
          note: null,
        })
        .expect(200);
      await http()
        .post(`/v1/customer/occasions/${request.id}/accept-quote`)
        .set('Authorization', as(host))
        .expect(200);
      for (const part of ['deposit', 'balance']) {
        const paid = (
          await http()
            .post(`/v1/customer/occasions/${request.id}/pay`)
            .set('Authorization', as(host))
            .set('Idempotency-Key', randomUUID())
            .send({ part, method: 'mada' })
            .expect(200)
        ).body as { payment: { id: string } };
        await capture(paid.payment.id);
      }
      const order = await prisma.order.findFirst({
        where: { occasionRequestId: request.id },
        select: { id: true },
      });
      if (order === null) throw new Error('No occasion order');
      return { requestId: request.id, orderId: order.id };
    };
    const newAnimal = async () => {
      const bookingId = await visited(platformId, null, host);
      const animalId = await platformAnimal(bookingId, 210_000, 50_000);
      await credit(host, 50_000);
      await payDeposit(animalId, 'wallet', randomUUID(), host).expect(200);
      return animalId;
    };
    const earningsOf = async (animalId: string) =>
      (
        await prisma.outboxEvent.findMany({
          where: {
            topic: 'finance.visit-earnings',
            payload: { path: ['referenceId'], equals: animalId },
          },
          orderBy: { createdAt: 'asc' },
        })
      ).map((row) => {
        const payload = row.payload as {
          referenceType: string;
          grossHalalas: string;
        };
        return [payload.referenceType, payload.grossHalalas];
      });

    // Slaughtered, then delivered: slaughtered for good.
    const delivered = await newAnimal();
    const first = await linkedAndPaid(delivered);
    await slaughter(first.orderId);
    const slaughteredView = await mine(delivered, host);
    expect(slaughteredView).toMatchObject({
      status: 'slaughtered',
      allowedActions: [],
    });
    // P5A3-3: the animal's slaughter time is the one the vendor entered on the order.
    expect(slaughteredView.slaughteredAt).toBe(
      (
        await prisma.order.findUniqueOrThrow({
          where: { id: first.orderId },
          select: { slaughteredAt: true },
        })
      ).slaughteredAt?.toISOString(),
    );
    await adminMove(first.orderId, 'ready');
    await adminMove(first.orderId, 'picked_up');
    await adminMove(first.orderId, 'out_for_delivery');
    const handedOver = animalJobDone(first.orderId, 'delivered');
    await adminMove(first.orderId, 'delivered');
    await handedOver;
    expect((await mine(delivered, host)).status).toBe('slaughtered');
    expect(await earningsOf(delivered)).toEqual([]);

    // Cancelled after slaughter: kept slaughtered, the vendor keeps the credit and the deposit (H1).
    const unsold = await newAnimal();
    const second = await linkedAndPaid(unsold);
    await slaughter(second.orderId);
    const followedAnimal = animalJobDone(second.orderId, 'cancelled');
    const followedOccasion = occasionJobDone(second.orderId);
    await adminCancel(second.orderId);
    await Promise.all([followedAnimal, followedOccasion]);
    expect((await occasion(second.requestId)).status).toBe('cancelled');
    expect(await mine(unsold, host)).toMatchObject({
      status: 'slaughtered',
      allowedActions: [],
    });
    expect(await earningsOf(unsold)).toEqual([
      ['visit-fee-credit', String(FEE)],
      ['animal-deposit', '50000'],
    ]);
    const again = await http()
      .post(`/v1/customer/animals/${unsold}/schedule`)
      .set('Authorization', as(host))
      .set('Idempotency-Key', randomUUID())
      .send({
        ...choice(eventDay),
        fulfilment: { method: 'pickup', date: eventDay },
        paymentMethod: 'mada',
        channel: 'app',
        locale: 'ar',
      })
      .expect(409);
    expect(again.body).toMatchObject({ code: 'ANIMAL_STATUS_CONFLICT' });

    // Cancelled before slaughter: back to deposit_paid with its deposit and credit (C10).
    const released = await newAnimal();
    const third = await linkedAndPaid(released);
    const releasedOccasion = occasionJobDone(third.orderId);
    const releasedAnimal = animalJobDone(third.orderId, 'cancelled');
    await adminCancel(third.orderId);
    await Promise.all([releasedOccasion, releasedAnimal]);
    expect(await mine(released, host)).toMatchObject({
      status: 'deposit_paid',
      occasionRequestId: null,
      depositHalalas: 50_000,
      visitFeeCreditHalalas: FEE,
    });
    expect(await earningsOf(released)).toEqual([]);
  });

  it('redirects GET and POST on the web animal deposit return route with 303', async () => {
    const animalId = randomUUID();
    const getEn = await http()
      .get(`/v1/webhooks/payments/fake/return/animal/${animalId}/web/en`)
      .expect(303);
    expect(getEn.headers.location).toMatch(
      new RegExp(`/en/animals/result\\?animalId=${animalId}$`),
    );

    const postAr = await http()
      .post(`/v1/webhooks/payments/fake/return/animal/${animalId}/web/ar`)
      .send({ status: 'paid' })
      .expect(303);
    expect(postAr.headers.location).toMatch(
      new RegExp(`/ar/animals/result\\?animalId=${animalId}$`),
    );
  });

  /** The other vendor's carcass product, made once for the link test. */
  let otherVendorProductId: string | null = null;
  let otherVendorSize = '';
  async function otherVendorProduct(): Promise<string> {
    if (otherVendorProductId === null) {
      otherVendorProductId = await catalog.published(
        otherOwner,
        admin,
        options,
      );
      otherVendorSize = await sizeOf(otherVendorProductId);
    }
    return otherVendorProductId;
  }
});
