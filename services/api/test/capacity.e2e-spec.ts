import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppError } from '@common/errors/app-error';
import { CLOCK } from '@common/time/clock.port';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { PrismaService } from '@infra/database/prisma.service';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CapacityService, SchedulingService } from '@modules/scheduling';
import { OperationsSettingsService } from '@modules/settings';
import { createHttpApp } from './support/create-http-app';
import { type TestUser, VendorJourney } from './support/vendor-journey';

const UNKNOWN_VENDOR = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';
/** The frozen now: 09:00 on 2030-06-01 in Riyadh (UTC+3), before every reserved day below. */
const NOW = new Date('2030-06-01T06:00:00Z');

/**
 * `CapacityService` against the database (SCH-API-2): taking the last place of a day is
 * atomic; and the admin capacity routes (`VendorCapacityService`). The day rows belong
 * to this suite's own vendors, so no other suite sees them; the operations settings are
 * only read.
 */
describe('Capacity (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let capacity: CapacityService;
  let transactions: TransactionRunner;
  let vendorId: string;

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        { provide: CLOCK, useValue: new FixedClock(NOW) },
      ],
    });
    prisma = app.get(PrismaService);
    capacity = app.get(CapacityService);
    transactions = app.get(TransactionRunner);
    vendors = new VendorJourney(app, sms, storage);
    vendorId = (await vendors.approvedVendor('capacity-vendor')).vendorId;
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    // The day rows go with the vendor (cascade).
    await vendors.cleanUp();
    await app.close();
  });

  /** A day with its own limit of `ordersLimit` orders and `carcassesLimit` carcasses, nothing booked. */
  async function dayWithLimit(
    date: string,
    ordersLimit: number,
    carcassesLimit = 10,
  ): Promise<void> {
    await prisma.dayCapacity.create({
      data: {
        vendorId,
        date: new Date(`${date}T00:00:00Z`),
        ordersLimit,
        carcassesLimit,
      },
    });
  }

  const reserve = (date: string, carcasses = 0) =>
    transactions.run(() => capacity.reserve({ vendorId, date, carcasses }));

  const outcome = (promise: Promise<void>): Promise<string> =>
    promise.then(
      () => 'reserved',
      (error: unknown) => (error instanceof AppError ? error.code : 'other'),
    );

  const booked = async (date: string) =>
    (
      await prisma.dayCapacity.findUniqueOrThrow({
        where: {
          vendorId_date: { vendorId, date: new Date(`${date}T00:00:00Z`) },
        },
      })
    ).ordersBooked;

  it('gives the last place to one of two reservations at once; the other is DAY_FULL', async () => {
    await dayWithLimit('2031-01-01', 1);

    const results = await Promise.all([
      outcome(reserve('2031-01-01')),
      outcome(reserve('2031-01-01')),
    ]);

    expect(results.sort()).toEqual(['DAY_FULL', 'reserved']);
    expect(await booked('2031-01-01')).toBe(1);
  });

  it('takes places up to the limit exactly, then refuses, and a release frees one', async () => {
    await dayWithLimit('2031-01-02', 2);

    expect(await outcome(reserve('2031-01-02'))).toBe('reserved');
    expect(await outcome(reserve('2031-01-02'))).toBe('reserved');
    expect(await outcome(reserve('2031-01-02'))).toBe('DAY_FULL');
    expect(await booked('2031-01-02')).toBe(2);

    await transactions.run(() =>
      capacity.release({ vendorId, date: '2031-01-02', carcasses: 0 }),
    );
    expect(await booked('2031-01-02')).toBe(1);
    expect(await outcome(reserve('2031-01-02'))).toBe('reserved');
  });

  it('refuses an order whose carcasses would pass the day’s carcass limit', async () => {
    await dayWithLimit('2031-01-03', 10, 2);

    expect(await outcome(reserve('2031-01-03', 3))).toBe('DAY_FULL');
    expect(await outcome(reserve('2031-01-03', 2))).toBe('reserved');
  });

  it('makes the day row on the first reservation of a day without one', async () => {
    expect(await outcome(reserve('2031-01-04'))).toBe('reserved');
    expect(await booked('2031-01-04')).toBe(1);
  });

  it('shows the bookings to the days computation', async () => {
    await dayWithLimit('2031-01-05', 3);
    await reserve('2031-01-05');

    const bookings = await capacity.bookingsOf(
      vendorId,
      '2031-01-05',
      '2031-01-06',
    );

    expect([...bookings.entries()]).toEqual([
      [
        '2031-01-05',
        {
          ordersBooked: 1,
          carcassesBooked: 0,
          ordersLimit: 3,
          carcassesLimit: 10,
          isClosedByVendor: null,
        },
      ],
    ]);
  });

  describe('admin routes', () => {
    let admin: TestUser;
    let customer: TestUser;
    /** A vendor of its own, so its limits never reach the reservations above. */
    let routeVendorId: string;
    let today: string;
    let horizon: number;

    beforeAll(async () => {
      const approved = await vendors.approvedVendor('capacity-route-vendor');
      routeVendorId = approved.vendorId;
      admin = approved.admin;
      customer = await vendors.customer();
      today = RiyadhCalendar.dateOf(NOW);
      horizon = (await app.get(OperationsSettingsService).current())
        .bookingHorizonDays;
    });

    const http = () => request(app.getHttpServer());
    const asAdmin = (call: request.Test) =>
      call.set('Authorization', `Bearer ${admin.accessToken}`);
    const path = (vendor = routeVendorId, date?: string) =>
      `/v1/admin/vendors/${vendor}/capacity${date === undefined ? '' : `/${date}`}`;
    const tomorrow = () => RiyadhCalendar.addDays(today, 1);
    const auditActions = async () =>
      (
        await prisma.auditLog.findMany({
          where: { entityId: routeVendorId, actorId: admin.userId },
          orderBy: { createdAt: 'asc' },
        })
      ).map((row) => [row.action, row.metadata]);

    type Capacity = {
      vendorId: string;
      ordersPerDay: number | null;
      carcassesPerDay: number | null;
      days: {
        date: string;
        ordersLimit: number | null;
        carcassesLimit: number | null;
        ordersBooked: number;
        carcassesBooked: number;
      }[];
    };
    const dayOf = (body: unknown, date: string) =>
      (body as Capacity).days.find((day) => day.date === date);

    it.each([
      ['get', path()],
      ['put', path()],
      ['put', path(UNKNOWN_VENDOR, '2031-01-01')],
      ['delete', path(UNKNOWN_VENDOR, '2031-01-01')],
    ] as const)(
      'refuses %s %s without a token (401) and to a customer (403)',
      async (method, url) => {
        const unsigned = await http()[method](url).expect(401);
        const asCustomer = await http()
          [method](url)
          .set('Authorization', `Bearer ${customer.accessToken}`)
          .expect(403);

        expect(unsigned.body).toMatchObject({ code: 'UNAUTHORIZED' });
        expect(asCustomer.body).toMatchObject({ code: 'FORBIDDEN' });
      },
    );

    it.each([
      ['get', path(UNKNOWN_VENDOR), undefined],
      ['put', path(UNKNOWN_VENDOR), { ordersPerDay: 5, carcassesPerDay: null }],
      [
        'put',
        path(UNKNOWN_VENDOR, '2031-01-01'),
        { ordersLimit: 5, carcassesLimit: null },
      ],
      ['delete', path(UNKNOWN_VENDOR, '2031-01-01'), undefined],
    ] as const)('answers %s %s with NOT_FOUND', async (method, url, body) => {
      const res = await asAdmin(http()[method](url)).send(body).expect(404);

      expect(res.body).toMatchObject({ code: 'NOT_FOUND' });
    });

    it('shows every day of the horizon from today, with no limits of its own yet', async () => {
      const res = await asAdmin(http().get(path())).expect(200);
      const body = res.body as Capacity;

      expect(body).toMatchObject({
        vendorId: routeVendorId,
        ordersPerDay: null,
        carcassesPerDay: null,
      });
      expect(body.days).toHaveLength(horizon);
      expect(body.days[0]).toEqual({
        date: today,
        ordersLimit: null,
        carcassesLimit: null,
        ordersBooked: 0,
        carcassesBooked: 0,
        isVendorClosed: false,
      });
      expect(body.days.at(-1)?.date).toBe(
        RiyadhCalendar.addDays(today, horizon - 1),
      );
    });

    it('sets the vendor’s daily limits, used by the next reservation, audited; null clears them', async () => {
      const set = await asAdmin(http().put(path()))
        .send({ ordersPerDay: 1, carcassesPerDay: 7 })
        .expect(200);

      expect(set.body).toMatchObject({ ordersPerDay: 1, carcassesPerDay: 7 });
      const reserve2 = () =>
        transactions.run(() =>
          capacity.reserve({
            vendorId: routeVendorId,
            date: '2031-02-01',
            carcasses: 0,
          }),
        );
      expect(await outcome(reserve2())).toBe('reserved');
      expect(await outcome(reserve2())).toBe('DAY_FULL');

      const cleared = await asAdmin(http().put(path()))
        .send({ ordersPerDay: null, carcassesPerDay: null })
        .expect(200);

      expect(cleared.body).toMatchObject({
        ordersPerDay: null,
        carcassesPerDay: null,
      });
      expect(await outcome(reserve2())).toBe('reserved');
      expect((await auditActions()).slice(-2)).toEqual([
        [
          'scheduling.vendor_capacity.updated',
          { ordersPerDay: 1, carcassesPerDay: 7 },
        ],
        [
          'scheduling.vendor_capacity.updated',
          { ordersPerDay: null, carcassesPerDay: null },
        ],
      ]);
    });

    const reserveOn = (date: string, carcasses = 0) =>
      outcome(
        transactions.run(() =>
          capacity.reserve({ vendorId: routeVendorId, date, carcasses }),
        ),
      );

    it('refuses a reservation past the vendor’s own carcass limit', async () => {
      await asAdmin(http().put(path()))
        .send({ ordersPerDay: null, carcassesPerDay: 7 })
        .expect(200);

      expect(await reserveOn('2031-02-10', 8)).toBe('DAY_FULL');
      expect(await reserveOn('2031-02-10', 7)).toBe('reserved');

      await asAdmin(http().put(path()))
        .send({ ordersPerDay: null, carcassesPerDay: null })
        .expect(200);
    });

    it('lets a day’s own limit override the vendor’s', async () => {
      await asAdmin(http().put(path()))
        .send({ ordersPerDay: 1, carcassesPerDay: null })
        .expect(200);
      await asAdmin(http().put(path(routeVendorId, '2031-02-11')))
        .send({ ordersLimit: 3, carcassesLimit: null })
        .expect(200);

      expect(await reserveOn('2031-02-11')).toBe('reserved');
      expect(await reserveOn('2031-02-11')).toBe('reserved');
      expect(await reserveOn('2031-02-12')).toBe('reserved');
      expect(await reserveOn('2031-02-12')).toBe('DAY_FULL');

      await asAdmin(http().put(path()))
        .send({ ordersPerDay: null, carcassesPerDay: null })
        .expect(200);
    });

    it('refuses a daily limit out of range', async () => {
      const res = await asAdmin(http().put(path()))
        .send({ ordersPerDay: 0, carcassesPerDay: null })
        .expect(400);

      expect(res.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'ordersPerDay' }],
      });
    });

    it('sets one day’s limits beside its bookings, audited; null clears a limit', async () => {
      const date = tomorrow();
      await transactions.run(() =>
        capacity.reserve({ vendorId: routeVendorId, date, carcasses: 0 }),
      );

      const set = await asAdmin(http().put(path(routeVendorId, date)))
        .send({ ordersLimit: 3, carcassesLimit: 2 })
        .expect(200);

      expect(dayOf(set.body, date)).toEqual({
        date,
        ordersLimit: 3,
        carcassesLimit: 2,
        ordersBooked: 1,
        carcassesBooked: 0,
        isVendorClosed: false,
      });

      const partly = await asAdmin(http().put(path(routeVendorId, date)))
        .send({ ordersLimit: null, carcassesLimit: 2 })
        .expect(200);

      expect(dayOf(partly.body, date)).toMatchObject({
        ordersLimit: null,
        carcassesLimit: 2,
        ordersBooked: 1,
      });
      expect((await auditActions()).slice(-2)).toEqual([
        [
          'scheduling.day_capacity.updated',
          { date, ordersLimit: 3, carcassesLimit: 2 },
        ],
        [
          'scheduling.day_capacity.updated',
          { date, ordersLimit: null, carcassesLimit: 2 },
        ],
      ]);
    });

    it('sets today but refuses a past day with notPast on date', async () => {
      await asAdmin(http().put(path(routeVendorId, today)))
        .send({ ordersLimit: 9, carcassesLimit: null })
        .expect(200);

      const res = await asAdmin(
        http().put(path(routeVendorId, RiyadhCalendar.addDays(today, -1))),
      )
        .send({ ordersLimit: 9, carcassesLimit: null })
        .expect(400);

      expect(res.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'date', constraints: ['notPast'] }],
      });
    });

    it('refuses a day limit out of range', async () => {
      const res = await asAdmin(http().put(path(routeVendorId, '2031-02-20')))
        .send({ ordersLimit: 0, carcassesLimit: null })
        .expect(400);

      expect(res.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'ordersLimit' }],
      });
    });

    it('refuses a date that is not a calendar day', async () => {
      const res = await asAdmin(http().put(path(routeVendorId, '2031-02-30')))
        .send({ ordersLimit: 9, carcassesLimit: null })
        .expect(400);

      expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    });

    it('removes one day’s limits, keeping its bookings, audited; a day without limits is NOT_FOUND', async () => {
      const date = RiyadhCalendar.addDays(today, 2);
      await reserveOn(date);
      await asAdmin(http().put(path(routeVendorId, date)))
        .send({ ordersLimit: 3, carcassesLimit: 2 })
        .expect(200);

      const res = await asAdmin(
        http().delete(path(routeVendorId, date)),
      ).expect(200);

      expect(dayOf(res.body, date)).toEqual({
        date,
        ordersLimit: null,
        carcassesLimit: null,
        ordersBooked: 1,
        carcassesBooked: 0,
        isVendorClosed: false,
      });
      expect((await auditActions()).at(-1)).toEqual([
        'scheduling.day_capacity.cleared',
        { date },
      ]);

      const again = await asAdmin(
        http().delete(path(routeVendorId, date)),
      ).expect(404);
      const never = await asAdmin(
        http().delete(path(routeVendorId, '2031-03-01')),
      ).expect(404);

      expect(again.body).toMatchObject({ code: 'NOT_FOUND' });
      expect(never.body).toMatchObject({ code: 'NOT_FOUND' });
    });
  });

  describe('the vendor’s own schedule', () => {
    let owner: TestUser;
    let admin: TestUser;
    let customer: TestUser;
    let ownVendorId: string;
    const today = RiyadhCalendar.dateOf(NOW);

    beforeAll(async () => {
      const approved = await vendors.approvedVendor('capacity-schedule-vendor');
      ownVendorId = approved.vendorId;
      owner = approved.owner;
      admin = approved.admin;
      customer = await vendors.customer();
    });

    type Schedule = {
      closedWeekdays: number[];
      ordersPerDay: number | null;
      maxOrdersPerDay: number;
      days: { date: string; isOpen: boolean; isException: boolean }[];
    };
    const http = () => request(app.getHttpServer());
    const as = (user: TestUser, call: request.Test) =>
      call.set('Authorization', `Bearer ${user.accessToken}`);
    const setWeek = (body: object) =>
      as(owner, http().put('/v1/vendor/schedule')).send(body);
    const setDay = (date: string, isOpen: boolean) =>
      as(owner, http().put(`/v1/vendor/schedule/days/${date}`)).send({
        isOpen,
      });
    const dayOf = (body: unknown, date: string) =>
      (body as Schedule).days.find((day) => day.date === date);
    const take = (date: string) =>
      outcome(
        transactions.run(() =>
          capacity.reserve({ vendorId: ownVendorId, date, carcasses: 0 }),
        ),
      );
    /** What a customer's checkout sees of the day. */
    const reasonOf = async (date: string) =>
      (
        await app.get(SchedulingService).availableDays({
          vendorId: ownVendorId,
          method: 'delivery',
          orderTypes: ['ready_meat'],
        })
      ).find((day) => day.date === date)?.reason;

    it('refuses no token (401), a customer and an admin (403)', async () => {
      await http().get('/v1/vendor/schedule').expect(401);
      await as(customer, http().get('/v1/vendor/schedule')).expect(403);
      await as(admin, http().put('/v1/vendor/schedule')).expect(403);
    });

    it('starts open every day, up to the admin’s limit', async () => {
      const res = await as(owner, http().get('/v1/vendor/schedule')).expect(
        200,
      );
      const body = res.body as Schedule;

      expect(body).toMatchObject({ closedWeekdays: [], ordersPerDay: null });
      expect(body.days[0]?.date).toBe(today);
      expect(body.days.every((day) => day.isOpen && !day.isException)).toBe(
        true,
      );
    });

    it('closes a weekday to customers and to reservations; one day can open against it', async () => {
      const date = RiyadhCalendar.addDays(today, 2);
      const weekday = RiyadhCalendar.dayOfWeek(date);

      const closed = await setWeek({
        closedWeekdays: [weekday],
        ordersPerDay: null,
      }).expect(200);

      expect(dayOf(closed.body, date)).toMatchObject({ isOpen: false });
      expect(await reasonOf(date)).toBe('VENDOR_CLOSED');
      expect(await take(date)).toBe('DAY_FULL');

      const opened = await setDay(date, true).expect(200);

      expect(dayOf(opened.body, date)).toMatchObject({
        isOpen: true,
        isException: true,
      });
      expect(await reasonOf(date)).toBeNull();
      expect(await take(date)).toBe('reserved');
      await setWeek({ closedWeekdays: [], ordersPerDay: null }).expect(200);
    });

    it('closes one day, shown to the admin; opened again it follows the week', async () => {
      const date = RiyadhCalendar.addDays(today, 3);
      await setDay(date, false).expect(200);

      expect(await reasonOf(date)).toBe('VENDOR_CLOSED');
      expect(await take(date)).toBe('DAY_FULL');
      const seen = await as(
        admin,
        http().get(`/v1/admin/vendors/${ownVendorId}/capacity`),
      ).expect(200);
      expect(dayOf(seen.body, date)).toMatchObject({ isVendorClosed: true });

      const opened = await setDay(date, true).expect(200);
      expect(dayOf(opened.body, date)).toMatchObject({
        isOpen: true,
        isException: false,
      });
      expect(await take(date)).toBe('reserved');
    });

    it('takes no more than the vendor’s own orders a day, nor the admin’s when lower', async () => {
      const date = RiyadhCalendar.addDays(today, 4);
      await setWeek({ closedWeekdays: [], ordersPerDay: 1 }).expect(200);

      expect(await take(date)).toBe('reserved');
      expect(await take(date)).toBe('DAY_FULL');
      expect(await reasonOf(date)).toBe('FULL');

      await as(admin, http().put(`/v1/admin/vendors/${ownVendorId}/capacity`))
        .send({ ordersPerDay: 3, carcassesPerDay: null })
        .expect(200);
      const over = await setWeek({
        closedWeekdays: [],
        ordersPerDay: 4,
      }).expect(400);
      expect(over.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'ordersPerDay', constraints: ['max'] }],
      });
      await setWeek({ closedWeekdays: [], ordersPerDay: 3 }).expect(200);
      expect(await take(date)).toBe('reserved');
      expect(await take(date)).toBe('reserved');
      expect(await take(date)).toBe('DAY_FULL');
    });

    it.each([
      { closedWeekdays: [7], ordersPerDay: null },
      { closedWeekdays: [5, 5], ordersPerDay: null },
      { closedWeekdays: [], ordersPerDay: 0 },
    ])('refuses %j', async (body) => {
      const res = await setWeek(body).expect(400);

      expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    });

    it('refuses a past day', async () => {
      const res = await setDay(RiyadhCalendar.addDays(today, -1), false).expect(
        400,
      );

      expect(res.body).toMatchObject({
        details: [{ field: 'date', constraints: ['withinHorizon'] }],
      });
    });
  });
});
