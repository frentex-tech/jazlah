import { createHttpApp } from './support/create-http-app';
import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { PrismaService } from '@infra/database/prisma.service';
import {
  FAKE_PAYMENT_SESSIONS,
  FakePaymentProvider,
} from '@integrations/payments/testing';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { ActOnVendorVisitBookingUseCase } from '@modules/visits/application/act-on-vendor-visit-booking.use-case';
import { CompleteVisitBookingsUseCase } from '@modules/visits/application/complete-visit-bookings.use-case';
import { ExpireVisitPaymentsUseCase } from '@modules/visits/application/expire-visit-payments.use-case';
import { SendVisitRefundsUseCase } from '@modules/visits/application/send-visit-refunds.use-case';
import { SendVisitRemindersUseCase } from '@modules/visits/application/send-visit-reminders.use-case';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Booking = {
  id: string;
  number: string;
  status: string;
  date: string;
  start: string;
  startsAt: string;
  visitors: number;
  feeCreditHalalas: number;
  paidWith: string | null;
  refundHalalas: number | null;
  refundStatus: string | null;
  farm: {
    phone: string | null;
    instructions: { ar: string | null; en: string | null } | null;
  } | null;
  payment: {
    id: string;
    method: string;
    status: string;
    nextAction: { redirectUrl: string; returnUrl: string } | null;
  } | null;
  allowedActions: string[];
};
type Event = { name: string; payload: Record<string, unknown> };

const HOUR = 3_600_000;
const FEE = 5_000;

/**
 * Visit bookings end to end (VIS-API-1 part B, docs/contracts/v11-part5/visits.md §15):
 * VIS-1, 3, 4, 5 (booking routes), 6, 7, 8, 9, 11 (booking actions), 12, 13, 14 and 15,
 * over two API instances sharing Redis. The jobs run by calling their use cases with the
 * suite's clock. Writes the `visits` and `wallet` flags and the visit settings singleton
 * (restored afterwards), so it belongs in the serial phase; it deletes its bookings,
 * payments, refunds, ledger, wallet, outbox and idempotency rows.
 */
describe('Visit bookings (e2e)', () => {
  const clock = new TestClock();
  const fake = new FakePaymentProvider();
  const sockets: Socket[] = [];
  let app: INestApplication<App>;
  let replica: INestApplication<App>;
  let replicaUrl: string;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  let owner: TestUser;
  let otherOwner: TestUser;
  let vendorId: string;
  let otherVendorId: string;
  let customer: TestUser;
  let other: TestUser;
  let config: PaymentsConfig;
  let savedFeatures: unknown = {};
  let savedSettings: Awaited<
    ReturnType<PrismaService['visitSettings']['findFirstOrThrow']>
  >;
  let today: string;
  /** Each test books its own day, so seats and D9 never meet across tests. */
  let nextDay = 2;
  /** Customers made by single tests, cleaned with the others. */
  const userCleanup: string[] = [];
  const daySlots = new Map<
    string,
    { start: string; end: string; capacity: number }[]
  >();

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const resetClock = () => clock.set(new Date());
  const setFlags = (flags: Record<string, boolean>) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || ${JSON.stringify(flags)}::jsonb
    WHERE "singleton"`;

  /** A fresh day with one 10:00–12:00 slot of `capacity` seats at `vendor`. */
  async function openDay(capacity = 6, vendor = vendorId): Promise<string> {
    const date = RiyadhCalendar.addDays(today, nextDay++);
    const slots = [{ start: '10:00', end: '12:00', capacity }];
    daySlots.set(`${vendor}|${date}`, slots);
    await prisma.vendorVisitOverride.create({
      data: {
        vendorId: vendor,
        date: new Date(`${date}T00:00:00.000Z`),
        closed: false,
        slots,
      },
    });
    return date;
  }

  const startsAtOf = (date: string) =>
    new Date(`${date}T07:00:00.000Z`).getTime();

  function book(
    date: string,
    options: {
      user?: TestUser;
      visitors?: number;
      method?: string;
      key?: string;
      vendor?: string;
    } = {},
  ) {
    return http()
      .post('/v1/customer/visits')
      .set('Authorization', as(options.user ?? customer))
      .set('Idempotency-Key', options.key ?? randomUUID())
      .send({
        vendorId: options.vendor ?? vendorId,
        date,
        start: '10:00',
        visitors: options.visitors ?? 2,
        ...(options.method === undefined ? {} : { method: options.method }),
      });
  }

  const mine = async (id: string, user = customer) =>
    (
      await http()
        .get(`/v1/customer/visits/${id}`)
        .set('Authorization', as(user))
        .expect(200)
    ).body as Booking;
  const vendorView = async (id: string, user = owner) =>
    (
      await http()
        .get(`/v1/vendor/visits/${id}`)
        .set('Authorization', as(user))
        .expect(200)
    ).body as Booking & { feePaid: boolean };
  const act = (id: string, action: string, body: object = {}, user = owner) =>
    http()
      .post(`/v1/vendor/visits/${id}/${action}`)
      .set('Authorization', as(user))
      .send(body);
  const cancelMine = (id: string, user = customer) =>
    http()
      .post(`/v1/customer/visits/${id}/cancel`)
      .set('Authorization', as(user))
      .send({});

  function capture(paymentId: string) {
    const callback = fake.resolve(paymentId, 'captured');
    if (callback === null) throw new Error('Missing fake session');
    return http()
      .post('/v1/webhooks/payments/fake')
      .set('Content-Type', 'application/json')
      .set(
        'x-fake-payment-signature',
        callback.headers['x-fake-payment-signature'],
      )
      .send(callback.rawBody.toString('utf8'));
  }

  /** A card booking of `date` captured through the webhook. */
  async function cardBooked(date: string, user = customer): Promise<Booking> {
    const created = (await book(date, { user, method: 'card' }).expect(201))
      .body as Booking;
    const paymentId = created.payment?.id;
    if (paymentId === undefined) throw new Error('No payment');
    await capture(paymentId).expect(200);
    return mine(created.id, user);
  }

  async function credit(user: TestUser, halalas: number): Promise<void> {
    await http()
      .post(`/v1/admin/customers/${user.userId}/wallet/adjustments`)
      .set('Authorization', as(admin))
      .set('Idempotency-Key', randomUUID())
      .send({ type: 'credit', amountHalalas: halalas, reason: 'رصيد تجربة' })
      .expect(201);
  }

  const noticesOf = async (bookingId: string) =>
    (
      await prisma.outboxEvent.findMany({
        where: {
          topic: 'notifications.transactional',
          payload: { path: ['visitBookingId'], equals: bookingId },
        },
        orderBy: { createdAt: 'asc' },
      })
    ).map((row) => (row.payload as { kind: string }).kind);

  async function listen(user: TestUser, target: string) {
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
    return events;
  }

  async function until(check: () => boolean, withinMs: number) {
    const started = Date.now();
    while (!check()) {
      if (Date.now() - started > withinMs)
        throw new Error('A condition this suite waited for never held');
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    config = {
      activeProvider: 'fake',
      deploymentEnv: 'development',
      publicBaseUrl: 'http://localhost',
      webBaseUrl: 'https://shop.example',
    };
    const options = {
      overrides: [
        { provide: CLOCK, useValue: clock },
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        { provide: FAKE_PAYMENT_SESSIONS, useValue: fake },
        { provide: paymentsConfig.KEY, useValue: config },
      ],
    };
    app = await createHttpApp(options);
    replica = await createHttpApp(options);
    prisma = app.get(PrismaService);
    await app.listen(0, '127.0.0.1');
    config.publicBaseUrl = await app.getUrl();
    await replica.listen(0, '127.0.0.1');
    replicaUrl = `http://127.0.0.1:${(replica.getHttpServer() as { address(): AddressInfo }).address().port}/rt`;
    journey = new VendorJourney(app, sms, storage);
    ({ vendorId, owner, admin } = await journey.approvedVendor('visit-book-a'));
    ({ vendorId: otherVendorId, owner: otherOwner } =
      await journey.approvedVendor('visit-book-b'));
    customer = await journey.customer('visit-book-customer');
    other = await journey.customer('visit-book-other');
    const settings = await prisma.operationsSettings.findFirstOrThrow({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings.features ?? {};
    savedSettings = await prisma.visitSettings.findFirstOrThrow({
      where: { singleton: true },
    });
    await prisma.visitSettings.update({
      where: { id: savedSettings.id },
      data: {
        minLeadMinutes: 0,
        bookingHorizonDays: 60,
        maxVisitorsPerBooking: 6,
      },
    });
    const farm = {
      farmLatitude: 24.7136,
      farmLongitude: 46.6753,
      farmAddress: 'الثمامة',
    };
    await prisma.vendor.update({
      where: { id: vendorId },
      data: {
        ...farm,
        visitsEnabled: true,
        visitFeeHalalas: FEE,
        feeCreditAvailable: true,
        contactPhone: '+966112345678',
        farmInstructionsAr: 'ادخل من البوابة الشرقية',
      },
    });
    await prisma.vendor.update({
      where: { id: otherVendorId },
      data: { ...farm, visitsEnabled: true, visitFeeHalalas: 0 },
    });
    await setFlags({ visits: true, wallet: true });
    clock.keepClearOfDayChanges(1);
    today = RiyadhCalendar.dateOf(clock.now());
  });

  afterEach(async () => {
    for (const socket of sockets.splice(0)) socket.disconnect();
    resetClock();
    fake.failRefund = false;
    if (prisma !== undefined) await setFlags({ visits: true, wallet: true });
  });

  afterAll(async () => {
    if (app === undefined) return;
    const vendorIds = [vendorId, otherVendorId];
    const userIds = [customer, other]
      .filter((user) => user !== undefined)
      .map((user) => user.userId)
      .concat(userCleanup);
    const bookings = await prisma.visitBooking.findMany({
      where: { vendorId: { in: vendorIds } },
      select: { id: true },
    });
    const bookingIds = bookings.map(({ id }) => id);
    const payment = { visitBookingId: { in: bookingIds } };
    const attempts = await prisma.payment.findMany({
      where: payment,
      select: { id: true },
    });
    const paymentIds = attempts.map(({ id }) => id);
    // The payment and wallet ledgers are insert-only in the application; a test removes its own rows.
    await prisma.refund.deleteMany({ where: { payment } });
    await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
    await prisma.paymentEvent.deleteMany({ where: { payment } });
    await prisma.auditLog.deleteMany({
      where: {
        entityId: { in: [...paymentIds, ...userIds, savedSettings.id] },
      },
    });
    for (const id of [...bookingIds, ...paymentIds])
      await prisma.outboxEvent.deleteMany({
        where: { sourceKey: { contains: id } },
      });
    await prisma.notification.deleteMany({
      where: { visitBookingId: { in: bookingIds } },
    });
    await prisma.payment.deleteMany({ where: payment });
    await prisma.walletTransaction.deleteMany({
      where: { wallet: { userId: { in: userIds } } },
    });
    await prisma.wallet.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.idempotencyKey.deleteMany({
      where: {
        operation: { in: ['visit-booking', 'visit-booking-pay'] },
        OR: userIds.map((id) => ({ key: { startsWith: `${id}:` } })),
      },
    });
    await prisma.visitBooking.deleteMany({
      where: { vendorId: { in: vendorIds } },
    });
    await prisma.visitSlotLoad.deleteMany({
      where: { vendorId: { in: vendorIds } },
    });
    await prisma.vendorVisitOverride.deleteMany({
      where: { vendorId: { in: vendorIds } },
    });
    await prisma.visitSettings.update({
      where: { id: savedSettings.id },
      data: {
        minLeadMinutes: savedSettings.minLeadMinutes,
        bookingHorizonDays: savedSettings.bookingHorizonDays,
        maxVisitorsPerBooking: savedSettings.maxVisitorsPerBooking,
      },
    });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await journey.cleanUp();
    await replica.close();
    await app.close();
  });

  it('VIS-1: two customers racing for the last seats get one booking and one SLOT_FULL', async () => {
    const date = await openDay(4, otherVendorId);
    await book(date, { vendor: otherVendorId, visitors: 2 }).expect(201);
    const answers = await Promise.all([
      book(date, { vendor: otherVendorId, visitors: 2, user: other }),
      (async () => {
        const third = await journey.customer('visit-book-racer');
        userCleanup.push(third.userId);
        return book(date, { vendor: otherVendorId, visitors: 2, user: third });
      })(),
    ]);
    expect(answers.map((res) => res.status).sort()).toEqual([201, 409]);
    const refused = answers.find((res) => res.status === 409);
    expect(refused?.body).toMatchObject({
      code: 'SLOT_FULL',
      details: { date, start: '10:00', remaining: 0 },
    });
    const calendar = await http()
      .get(`/v1/vendor/visit-slots?from=${date}&to=${date}`)
      .set('Authorization', as(otherOwner))
      .expect(200);
    expect(
      (calendar.body as { days: { slots: { remaining: number }[] }[] }).days[0]
        ?.slots[0]?.remaining,
    ).toBe(0);
  });

  it('VIS-3: a booking on one instance reaches the vendor socket on the other, a cancel too; nothing while the flag is off', async () => {
    const vendorEvents = await listen(otherOwner, replicaUrl);
    const date = await openDay(6, otherVendorId);
    const created = (await book(date, { vendor: otherVendorId }).expect(201))
      .body as Booking;
    const started = Date.now();
    await until(
      () => vendorEvents.some((event) => event.name === 'visit.booked'),
      1_000,
    );
    expect(Date.now() - started).toBeLessThan(1_000);
    expect(vendorEvents[0]?.payload).toEqual({
      bookingId: created.id,
      vendorId: otherVendorId,
      status: 'booked',
      date,
      start: '10:00',
      end: '12:00',
      visitors: 2,
    });
    await cancelMine(created.id).expect(200);
    await until(
      () => vendorEvents.some((event) => event.name === 'visit.cancelled'),
      1_000,
    );
    expect(
      vendorEvents.find((event) => event.name === 'visit.cancelled')?.payload,
    ).toMatchObject({ bookingId: created.id, cancelledBy: 'customer' });

    // With the flag off (the routes are closed) a cancel of a booked visit sends nothing.
    const second = (
      await book(date, { vendor: otherVendorId, user: other }).expect(201)
    ).body as Booking;
    await until(() => vendorEvents.length === 3, 1_000);
    await setFlags({ visits: false });
    await app
      .get(ActOnVendorVisitBookingUseCase)
      .execute(otherVendorId, second.id, 'cancel', 'مطر');
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(vendorEvents.map((event) => event.name)).toEqual([
      'visit.booked',
      'visit.cancelled',
      'visit.booked',
    ]);
    expect(await noticesOf(second.id)).toEqual(['visit_booked']);
  });

  it('VIS-4 and VIS-12: each cancel path refunds what it owes, and the fee credit follows', async () => {
    // A card booking cancelled 25 h before: one full refund.
    const early = await cardBooked(await openDay());
    expect(early.feeCreditHalalas).toBe(0);
    clock.set(new Date(startsAtOf(early.date) - 25 * HOUR));
    const cancelled = (await cancelMine(early.id).expect(200)).body as Booking;
    expect(cancelled).toMatchObject({
      status: 'cancelled',
      refundHalalas: FEE,
      feeCreditHalalas: 0,
    });
    const again = (await cancelMine(early.id).expect(200)).body as Booking;
    expect(again).toEqual(await mine(early.id));
    expect(
      await prisma.refund.findMany({
        where: { paymentId: early.payment?.id },
        select: { reason: true, amountHalalas: true },
      }),
    ).toEqual([{ reason: 'visit_cancel', amountHalalas: BigInt(FEE) }]);
    resetClock();

    // 23 h before: nothing back.
    const late = await cardBooked(await openDay());
    clock.set(new Date(startsAtOf(late.date) - 23 * HOUR));
    expect((await cancelMine(late.id).expect(200)).body).toMatchObject({
      refundHalalas: 0,
      refundStatus: null,
    });
    expect(
      await prisma.refund.count({ where: { paymentId: late.payment?.id } }),
    ).toBe(0);
    resetClock();

    // A vendor cancel: the full fee and the customer's notice.
    const byVendor = await cardBooked(await openDay());
    expect(
      (
        await act(byVendor.id, 'cancel', { reason: 'صيانة المزرعة' }).expect(
          200,
        )
      ).body,
    ).toMatchObject({ cancelledBy: 'vendor', refundHalalas: FEE });
    expect(await noticesOf(byVendor.id)).toEqual([
      'visit_booked',
      'visit_cancelled_by_vendor',
    ]);

    // A no-show: nothing back, no credit.
    const missed = await cardBooked(await openDay());
    clock.set(new Date(startsAtOf(missed.date) + HOUR));
    expect((await act(missed.id, 'no-show').expect(200)).body).toMatchObject({
      status: 'no_show',
      refundHalalas: null,
      feeCreditHalalas: 0,
    });
    expect(
      await prisma.refund.count({ where: { paymentId: missed.payment?.id } }),
    ).toBe(0);
    resetClock();

    // A wallet booking: one visit_refund movement.
    await credit(customer, FEE);
    const fromWallet = (
      await book(await openDay(), { method: 'wallet' }).expect(201)
    ).body as Booking;
    expect(fromWallet).toMatchObject({
      status: 'booked',
      paidWith: 'wallet',
      payment: null,
    });
    await cancelMine(fromWallet.id).expect(200);
    await cancelMine(fromWallet.id).expect(200);
    expect(
      await prisma.walletTransaction.findMany({
        where: { referenceId: fromWallet.id },
        select: { kind: true, amountHalalas: true },
        orderBy: { createdAt: 'asc' },
      }),
    ).toEqual([
      { kind: 'visit_payment', amountHalalas: -FEE },
      { kind: 'visit_refund', amountHalalas: FEE },
    ]);
    expect((await mine(fromWallet.id)).refundStatus).toBe('refunded');

    // A checked-in card booking: the fee becomes the credit (VIS-12).
    const visited = await cardBooked(await openDay());
    clock.set(new Date(startsAtOf(visited.date)));
    const checkedIn = (await act(visited.id, 'check-in').expect(200))
      .body as Booking;
    expect(checkedIn.feeCreditHalalas).toBe(FEE);
    expect((await mine(visited.id)).feeCreditHalalas).toBe(FEE);
    resetClock();

    // A free booking never has a credit.
    const free = (
      await book(await openDay(6, otherVendorId), {
        vendor: otherVendorId,
      }).expect(201)
    ).body as Booking;
    expect(free).toMatchObject({
      feeCreditHalalas: 0,
      paidWith: null,
      payment: null,
    });
  });

  it('VIS-4: a capture after expiry is refunded whole', async () => {
    const created = (
      await book(await openDay(), { method: 'card' }).expect(201)
    ).body as Booking;
    clock.set(new Date(clock.now().getTime() + 16 * 60_000));
    expect(
      await app.get(ExpireVisitPaymentsUseCase).execute(),
    ).toBeGreaterThanOrEqual(1);
    const paymentId = created.payment?.id ?? '';
    await capture(paymentId).expect(200);
    expect(await mine(created.id)).toMatchObject({
      status: 'expired',
      refundHalalas: FEE,
      refundStatus: 'refunded',
    });
    expect(
      await prisma.payment.findUnique({ where: { id: paymentId } }),
    ).toMatchObject({
      status: 'refunded',
    });
    expect(
      await prisma.refund.findMany({
        where: { paymentId },
        select: { reason: true },
      }),
    ).toEqual([{ reason: 'late_capture' }]);
  });

  it('VIS-5: the customer, vendor and admin booking routes answer FEATURE_DISABLED while visits are off, and no reminder goes', async () => {
    const booked = await cardBooked(await openDay());
    await setFlags({ visits: false });
    for (const [method, path, user] of [
      ['get', '/v1/customer/visits', customer],
      ['get', `/v1/customer/visits/${booked.id}`, customer],
      ['post', '/v1/customer/visits', customer],
      ['post', `/v1/customer/visits/${booked.id}/pay`, customer],
      ['post', `/v1/customer/visits/${booked.id}/cancel`, customer],
      ['get', '/v1/vendor/visits', owner],
      ['get', `/v1/vendor/visits/${booked.id}`, owner],
      ['post', `/v1/vendor/visits/${booked.id}/check-in`, owner],
      ['post', `/v1/vendor/visits/${booked.id}/no-show`, owner],
      ['post', `/v1/vendor/visits/${booked.id}/cancel`, owner],
      ['get', '/v1/admin/visits', admin],
      ['get', `/v1/admin/visits/${booked.id}`, admin],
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
    clock.set(new Date(startsAtOf(booked.date) - HOUR));
    await app.get(SendVisitRemindersUseCase).execute();
    expect(await noticesOf(booked.id)).toEqual(['visit_booked']);
  });

  it('VIS-6 and VIS-11: a card booking holds, the webhook books it once, and expiry frees the seats', async () => {
    const date = await openDay(4);
    const created = (await book(date, { method: 'card' }).expect(201))
      .body as Booking;
    expect(created).toMatchObject({
      status: 'pending_payment',
      number: expect.stringMatching(/^VS-\d+$/u) as unknown,
      allowedActions: ['pay', 'cancel'],
    });
    expect(created.payment?.nextAction?.redirectUrl).toEqual(
      expect.any(String),
    );
    expect(created.payment?.nextAction?.returnUrl).toBe(
      `${config.publicBaseUrl}/v1/webhooks/payments/fake/return/visit/${created.id}`,
    );
    expect(created).toEqual(await mine(created.id));

    const vendorEvents = await listen(owner, replicaUrl);
    await capture(created.payment?.id ?? '').expect(200);
    await capture(created.payment?.id ?? '').expect(200);
    const booked = await mine(created.id);
    expect(booked).toMatchObject({ status: 'booked', paidWith: 'card' });
    expect(booked.farm).toMatchObject({
      phone: '+966112345678',
      instructions: { ar: 'ادخل من البوابة الشرقية', en: null },
    });
    expect(await noticesOf(created.id)).toEqual(['visit_booked']);
    await until(() => vendorEvents.length > 0, 1_000);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(vendorEvents.map((event) => event.name)).toEqual(['visit.booked']);
    expect(
      await prisma.paymentLedgerEntry.count({
        where: { paymentId: created.payment?.id },
      }),
    ).toBe(1);

    // Another hold of the same day expires and gives its seats back.
    const held = (await book(date, { method: 'mada', user: other }).expect(201))
      .body as Booking;
    clock.set(new Date(clock.now().getTime() + 16 * 60_000));
    await app.get(ExpireVisitPaymentsUseCase).execute();
    expect(await mine(held.id, other)).toMatchObject({
      status: 'expired',
      refundHalalas: 0,
      allowedActions: [],
    });
    expect(
      await prisma.visitSlotLoad.findFirst({
        where: { vendorId, date: new Date(`${date}T00:00:00.000Z`) },
        select: { visitorsBooked: true },
      }),
    ).toEqual({ visitorsBooked: 2 });
    // The farm phone is hidden once the booking is no longer active.
    expect((await mine(held.id, other)).farm?.phone).toBeNull();
  });

  it('VIS-7 and VIS-11: the same key answers the same booking; double actions have one effect', async () => {
    const date = await openDay(6, otherVendorId);
    const key = randomUUID();
    const first = (await book(date, { vendor: otherVendorId, key }).expect(201))
      .body as Booking;
    const repeat = (
      await book(date, { vendor: otherVendorId, key }).expect(201)
    ).body as Booking;
    expect(repeat).toEqual(first);
    const reused = await book(date, {
      vendor: otherVendorId,
      key,
      visitors: 3,
    }).expect(422);
    expect(reused.body).toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
    const twice = await book(date, { vendor: otherVendorId }).expect(409);
    expect(twice.body).toMatchObject({
      code: 'VISIT_ALREADY_BOOKED',
      details: { bookingId: first.id },
    });

    clock.set(new Date(startsAtOf(date)));
    const checkIns = await Promise.all([
      act(first.id, 'check-in', {}, otherOwner),
      act(first.id, 'check-in', {}, otherOwner),
    ]);
    expect(checkIns.map((res) => res.status)).toEqual([200, 200]);
    expect(checkIns[1]?.body).toEqual(checkIns[0]?.body);
    expect(checkIns[0]?.body).toEqual(await vendorView(first.id, otherOwner));
    expect(checkIns[0]?.body).toMatchObject({
      status: 'checked_in',
      allowedActions: [],
    });
    resetClock();

    const toCancel = (
      await book(await openDay(6, otherVendorId), {
        vendor: otherVendorId,
      }).expect(201)
    ).body as Booking;
    const cancels = await Promise.all([
      act(toCancel.id, 'cancel', { reason: 'مطر' }, otherOwner),
      act(toCancel.id, 'cancel', { reason: 'مطر' }, otherOwner),
    ]);
    expect(cancels.map((res) => res.status)).toEqual([200, 200]);
    expect(cancels[0]?.body).toEqual(await vendorView(toCancel.id, otherOwner));
    expect(await noticesOf(toCancel.id)).toEqual([
      'visit_booked',
      'visit_cancelled_by_vendor',
    ]);
  });

  it('VIS-8: other parties see 404, customer tokens get 403, a blocked customer ACCOUNT_DISABLED', async () => {
    const booked = (
      await book(await openDay(6, otherVendorId), {
        vendor: otherVendorId,
      }).expect(201)
    ).body as Booking;
    await http()
      .get(`/v1/customer/visits/${booked.id}`)
      .set('Authorization', as(other))
      .expect(404);
    await cancelMine(booked.id, other).expect(404);
    await http()
      .get(`/v1/vendor/visits/${booked.id}`)
      .set('Authorization', as(owner))
      .expect(404);
    await act(booked.id, 'cancel', { reason: 'ليس لي' }).expect(404);
    await http()
      .get('/v1/vendor/visits')
      .set('Authorization', as(customer))
      .expect(403);
    await http()
      .get('/v1/admin/visits')
      .set('Authorization', as(owner))
      .expect(403);

    // A vendor whose visits were switched off still works its bookings (D4).
    await prisma.vendor.update({
      where: { id: otherVendorId },
      data: { visitsEnabled: false },
    });
    try {
      expect((await vendorView(booked.id, otherOwner)).id).toBe(booked.id);
    } finally {
      await prisma.vendor.update({
        where: { id: otherVendorId },
        data: { visitsEnabled: true },
      });
    }

    const blocked = await journey.customer('visit-book-blocked');
    userCleanup.push(blocked.userId);
    await http()
      .post(`/v1/admin/customers/${blocked.userId}/block`)
      .set('Authorization', as(admin))
      .send({ reason: 'تجربة الحظر' })
      .expect(200);
    const refused = await http()
      .get('/v1/customer/visits')
      .set('Authorization', as(blocked))
      .expect(403);
    expect(refused.body).toMatchObject({ code: 'ACCOUNT_DISABLED' });
  });

  it('VIS-9: the 24 h and 2 h reminders go once each, only the 2 h one for a late booking, none once cancelled', async () => {
    const ahead = await cardBooked(await openDay());
    const starts = startsAtOf(ahead.date);
    const reminders = app.get(SendVisitRemindersUseCase);
    clock.set(new Date(starts - 23 * HOUR));
    await reminders.execute();
    await reminders.execute();
    clock.set(new Date(starts - 90 * 60_000));
    await reminders.execute();
    await reminders.execute();
    expect(await noticesOf(ahead.id)).toEqual([
      'visit_booked',
      'visit_reminder_24h',
      'visit_reminder_2h',
    ]);
    resetClock();

    // Booked 10 h ahead: only the 2 h reminder.
    const lateDate = await openDay();
    const lateStarts = startsAtOf(lateDate);
    clock.set(new Date(lateStarts - 10 * HOUR));
    await credit(other, FEE);
    const tenHours = (
      await book(lateDate, { user: other, method: 'wallet' }).expect(201)
    ).body as Booking;
    clock.set(new Date(lateStarts - 9 * HOUR));
    await reminders.execute();
    clock.set(new Date(lateStarts - HOUR));
    await reminders.execute();
    expect(await noticesOf(tenHours.id)).toEqual([
      'visit_booked',
      'visit_reminder_2h',
    ]);
    resetClock();

    // Cancelled: none.
    const gone = await cardBooked(await openDay());
    await cancelMine(gone.id).expect(200);
    clock.set(new Date(startsAtOf(gone.date) - HOUR));
    await reminders.execute();
    expect(await noticesOf(gone.id)).toEqual(['visit_booked']);
  });

  it('VIS-13: completion closes a check-in the next day and a missed visit two days after', async () => {
    const visitedDate = await openDay(6, otherVendorId);
    const visited = (
      await book(visitedDate, { vendor: otherVendorId }).expect(201)
    ).body as Booking;
    const missed = (
      await book(visitedDate, { vendor: otherVendorId, user: other }).expect(
        201,
      )
    ).body as Booking;
    clock.set(new Date(startsAtOf(visitedDate)));
    await act(visited.id, 'check-in', {}, otherOwner).expect(200);
    const complete = app.get(CompleteVisitBookingsUseCase);
    await complete.execute();
    expect((await mine(visited.id)).status).toBe('checked_in');
    clock.set(new Date(startsAtOf(visitedDate) + 24 * HOUR));
    await complete.execute();
    expect((await mine(visited.id)).status).toBe('completed');
    expect((await mine(missed.id, other)).status).toBe('booked');
    clock.set(new Date(startsAtOf(visitedDate) + 48 * HOUR));
    await complete.execute();
    expect((await mine(missed.id, other)).status).toBe('no_show');
  });

  it('VIS-14: a refused card refund stays pending until the retry refunds it, with one ledger refund', async () => {
    const booked = await cardBooked(await openDay());
    fake.failRefund = true;
    expect((await cancelMine(booked.id).expect(200)).body).toMatchObject({
      refundHalalas: FEE,
      refundStatus: 'pending',
    });
    const refunds = app.get(SendVisitRefundsUseCase);
    await refunds.execute();
    expect((await mine(booked.id)).refundStatus).toBe('pending');
    fake.failRefund = false;
    await refunds.execute();
    await refunds.execute();
    expect((await mine(booked.id)).refundStatus).toBe('refunded');
    const paymentId = booked.payment?.id ?? '';
    expect(
      await prisma.payment.findUnique({ where: { id: paymentId } }),
    ).toMatchObject({
      status: 'refunded',
    });
    expect(
      await prisma.paymentLedgerEntry.findMany({
        where: { paymentId },
        select: { kind: true },
        orderBy: { createdAt: 'asc' },
      }),
    ).toEqual([{ kind: 'capture' }, { kind: 'refund' }]);
  });

  it('VIS-15: with a card attempt open, wallet is PAYMENT_IN_PROGRESS and the same method answers the same page', async () => {
    await credit(customer, FEE);
    const created = (
      await book(await openDay(), { method: 'card' }).expect(201)
    ).body as Booking;
    const pay = (method: string) =>
      http()
        .post(`/v1/customer/visits/${created.id}/pay`)
        .set('Authorization', as(customer))
        .set('Idempotency-Key', randomUUID())
        .send({ method });
    const refused = await pay('wallet').expect(409);
    expect(refused.body).toMatchObject({
      code: 'PAYMENT_IN_PROGRESS',
      details: { paymentId: created.payment?.id },
    });
    expect(
      await prisma.walletTransaction.count({
        where: { referenceId: created.id },
      }),
    ).toBe(0);
    const same = (await pay('card').expect(200)).body as Booking;
    expect(same.payment?.nextAction?.redirectUrl).toBe(
      created.payment?.nextAction?.redirectUrl,
    );
    expect(same).toEqual(await mine(created.id));
  });

  it('lists the bookings to each audience with their number', async () => {
    const booked = await cardBooked(await openDay());
    const upcoming = (
      await http()
        .get('/v1/customer/visits?when=upcoming')
        .set('Authorization', as(customer))
        .expect(200)
    ).body as { items: Booking[] };
    expect(upcoming.items.map((item) => item.id)).toContain(booked.id);
    const vendorList = (
      await http()
        .get(`/v1/vendor/visits?from=${booked.date}&to=${booked.date}`)
        .set('Authorization', as(owner))
        .expect(200)
    ).body as { items: Booking[] };
    expect(
      vendorList.items.map((item) => [item.id, item.number]),
    ).toContainEqual([booked.id, booked.number]);
    const adminList = (
      await http()
        .get(
          `/v1/admin/visits?vendorId=${vendorId}&from=${booked.date}&to=${booked.date}`,
        )
        .set('Authorization', as(admin))
        .expect(200)
    ).body as { items: Booking[] };
    expect(adminList.items.map((item) => item.number)).toContain(booked.number);
    const detail = (
      await http()
        .get(`/v1/admin/visits/${booked.id}`)
        .set('Authorization', as(admin))
        .expect(200)
    ).body as Booking & { farm?: unknown };
    expect(detail.number).toBe(booked.number);
    expect(detail.farm).toBeUndefined();
  });
});
