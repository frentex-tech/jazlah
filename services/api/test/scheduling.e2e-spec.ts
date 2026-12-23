import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import { AppError } from '@common/errors/app-error';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { CLOCK } from '@common/time/clock.port';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { Prisma } from '@infra/database/generated/prisma/client';
import type { OperationsSettings as OperationsSettingsRow } from '@infra/database/generated/prisma/client';
import { PrismaService } from '@infra/database/prisma.service';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { TransitionOrderUseCase } from '@modules/orders';
import {
  CapacityService,
  SchedulingService,
  type SchedulingOrderType,
} from '@modules/scheduling';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Day = {
  date: string;
  isAvailable: boolean;
  reason: string | null;
  window: { start: string; end: string } | null;
};
type Method = 'delivery' | 'pickup';

/** The Riyadh day every case starts from (a Wednesday); `day(n)` is n days after it. */
const D0 = '2027-03-10';
const day = (offset: number): string => {
  const date = new Date(`${D0}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};
/** The instant of a Riyadh wall-clock time (UTC+3), `'2027-03-10T11:59'`. */
const riyadh = (local: string): Date => new Date(`${local}:00+03:00`);

type CutoffRule = { time: string | null; leadDays: number };

/** The settings every case starts from; a case changes only what its row names. */
const CUTOFFS: Record<
  'readyMeat' | 'carcass' | 'cooked' | 'occasion' | 'adha',
  CutoffRule
> = {
  readyMeat: { time: '12:00', leadDays: 0 },
  carcass: { time: '10:00', leadDays: 1 },
  cooked: { time: '14:00', leadDays: 0 },
  occasion: { time: '16:00', leadDays: 2 },
  adha: { time: '20:00', leadDays: 3 },
};
const BASELINE = {
  cutoffs: CUTOFFS,
  bookingHorizonDays: 14,
  closedDays: [] as object[],
  defaultOrdersPerDay: 40,
  defaultCarcassesPerDay: 10,
  isPaused: false,
  pauseMessageAr: null as string | null,
  pauseMessageEn: null as string | null,
  minOrderHalalas: 0,
  codEnabled: true,
  codMaxOrderHalalas: null as number | null,
  codAllowedOrderTypes: ['ready_meat', 'carcass', 'cooked', 'occasion'],
  codConfirmation: 'review',
};

/**
 * The scheduling test plan (`docs/qa/scheduling-test-plan.md`, SCH-QA-1): one test per
 * row, each named by its row id, with the time frozen through the shared `CLOCK`
 * (`FixedClock`, never the real now). Carts hold only ready meat in Sprint 3
 * (DECISIONS.md), so the other kinds of order and mixed carts are asked of the real
 * `SchedulingService` of the same app, on the same settings row and day rows.
 * The suite writes the operations settings row: scripts/e2e.mjs runs it in the serial
 * phase, and it puts the row back when it ends.
 */
describe('Scheduling (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let checkout: CheckoutSteps;
  let scheduling: SchedulingService;
  let owner: TestUser;
  let admin: TestUser;
  let vendorId: string;
  let options: CatalogOptions;
  let productId: string;
  let saved: OperationsSettingsRow;
  const clock = new FixedClock(riyadh(`${D0}T09:00`));

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        { provide: CLOCK, useValue: clock },
      ],
    });
    prisma = app.get(PrismaService);
    scheduling = app.get(SchedulingService);
    vendors = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, vendors);
    checkout = new CheckoutSteps(vendors, catalog);
    const vendor = await vendors.approvedVendor('scheduling-vendor');
    owner = vendor.owner;
    admin = vendor.admin;
    vendorId = vendor.vendorId;
    options = await catalog.options(vendor.admin);
    productId = await catalog.published(owner, vendor.admin, options);
    saved = await prisma.operationsSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
  });

  beforeEach(async () => {
    clock.set(riyadh(`${D0}T09:00`));
    await configure({});
  });

  afterEach(async () => {
    // The day rows are this suite's vendor's own; no other suite reads them.
    await prisma.dayCapacity.deleteMany({ where: { vendorId } });
    await prisma.vendorCapacity.deleteMany({ where: { vendorId } });
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    await prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        deliveryWindowStart: saved.deliveryWindowStart,
        deliveryWindowEnd: saved.deliveryWindowEnd,
        cutoffs: saved.cutoffs as Prisma.InputJsonValue,
        defaultOrdersPerDay: saved.defaultOrdersPerDay,
        defaultCarcassesPerDay: saved.defaultCarcassesPerDay,
        codEnabled: saved.codEnabled,
        codMaxOrderHalalas: saved.codMaxOrderHalalas,
        codAllowedOrderTypes: saved.codAllowedOrderTypes,
        codConfirmation: saved.codConfirmation,
        bookingHorizonDays: saved.bookingHorizonDays,
        minOrderHalalas: saved.minOrderHalalas,
        deliveryFeeHalalas: saved.deliveryFeeHalalas,
        complaintWindowHours: saved.complaintWindowHours,
        closedDays: saved.closedDays as Prisma.InputJsonValue,
        isPaused: saved.isPaused,
        pauseMessageAr: saved.pauseMessageAr,
        pauseMessageEn: saved.pauseMessageEn,
      },
    });
    // An order restricts the deletion of its customer and its vendor (lines and history cascade).
    await prisma.order.deleteMany({ where: { vendorId } });
    await prisma.dayCapacity.deleteMany({ where: { vendorId } });
    await catalog.cleanUp();
    await vendors.cleanUp();
    await app.close();
  });

  const bearer = (user: TestUser): [string, string] => [
    'Authorization',
    `Bearer ${user.accessToken}`,
  ];
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;

  /** The baseline settings with `changes` on top; `cutoffs` merges per kind of order. */
  function configure(
    changes: Partial<Omit<typeof BASELINE, 'cutoffs'>> & {
      cutoffs?: Partial<typeof CUTOFFS>;
    },
  ) {
    return prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        ...BASELINE,
        ...changes,
        cutoffs: { ...CUTOFFS, ...changes.cutoffs },
      },
    });
  }

  const at = (local: string) => clock.set(riyadh(local));

  /** A signed-in, named customer with one line of ready meat in the cart. */
  async function shopper(label: string): Promise<TestUser> {
    const user = await checkout.namedCustomer(label);
    await checkout.addToCart(user, productId, options, 1);
    return user;
  }

  const daysRoute = (user: TestUser, method: Method) =>
    catalog.http
      .get(`/v1/customer/checkout/days?method=${method}`)
      .set(...bearer(user));

  async function daysOf(user: TestUser, method: Method): Promise<Day[]> {
    return (
      (await daysRoute(user, method).expect(200)).body as { items: Day[] }
    ).items;
  }

  const firstAvailable = (days: readonly Day[]) =>
    days.find((d) => d.isAvailable)?.date;
  const reasonOn = (days: readonly Day[], date: string) =>
    days.find((d) => d.date === date)?.reason;

  const choosePickup = (user: TestUser, date: string) =>
    catalog.http
      .patch('/v1/customer/cart/fulfilment')
      .set(...bearer(user))
      .send({ method: 'pickup', date });

  async function serviceDays(
    orderTypes: SchedulingOrderType[],
    method: Method = 'pickup',
  ) {
    return (await scheduling.availableDays({
      vendorId,
      method,
      orderTypes,
    })) as Day[];
  }

  /** A placed pickup order on `date` for a new customer. */
  async function placedOn(label: string, date: string) {
    const user = await shopper(label);
    await choosePickup(user, date).expect(200);
    const res = await checkout.place(user).expect(201);
    return (res.body as PlacedOrderBody).order;
  }

  describe('cut-off and lead days (ready meat, through the days route)', () => {
    it.each([
      ['CUT-01', '11:59', { time: '12:00', leadDays: 0 }, day(0), []],
      ['CUT-02', '12:00', { time: '12:00', leadDays: 0 }, day(0), []],
      ['CUT-03', '12:01', { time: '12:00', leadDays: 0 }, day(1), [day(0)]],
      [
        'CUT-04',
        '10:00',
        { time: '12:00', leadDays: 2 },
        day(2),
        [day(0), day(1)],
      ],
      [
        'CUT-05',
        '12:01',
        { time: '12:00', leadDays: 2 },
        day(3),
        [day(0), day(1), day(2)],
      ],
      ['CUT-06', '23:59', { time: null, leadDays: 1 }, day(1), [day(0)]],
    ] as const)(
      '%s: at %s Riyadh with ready meat %o the first day is %s',
      async (_id, time, rule, first, pastCutoff) => {
        await configure({ cutoffs: { readyMeat: rule } });
        const user = await shopper(`sch-${_id}`);
        at(`${D0}T${time}`);

        const days = await daysOf(user, 'delivery');

        expect(firstAvailable(days)).toBe(first);
        expect(
          days.filter((d) => d.reason === 'PAST_CUTOFF').map((d) => d.date),
        ).toEqual(pastCutoff);
        expect(days.find((d) => d.date === first)).toMatchObject({
          reason: null,
          window: { start: expect.any(String) as unknown },
        });
      },
    );
  });

  describe('each kind of order’s cut-off (SchedulingService)', () => {
    it.each([
      ['TYP-01', 'carcass', '09:59', day(1)],
      ['TYP-02', 'carcass', '10:01', day(2)],
      ['TYP-03', 'cooked', '13:59', day(0)],
      ['TYP-04', 'cooked', '14:01', day(1)],
      ['TYP-05', 'occasion', '15:59', day(2)],
      ['TYP-06', 'occasion', '16:01', day(3)],
      // TYP-07/08 (adha): Adha days are the season's since #131; cutoffs.adha on them is
      // proven in compute-adha-checkout-days.spec.ts and adha-booking.e2e-spec.ts.
    ] as const)(
      '%s: %s at %s Riyadh starts on %s',
      async (_id, type, time, first) => {
        at(`${D0}T${time}`);

        const days = await serviceDays([type]);

        expect(firstAvailable(days)).toBe(first);
        expect(
          days.filter((d) => d.date < first).every((d) => !d.isAvailable),
        ).toBe(true);
      },
    );
  });

  describe('midnight in Riyadh, not UTC', () => {
    it('MID-01: at 00:30 Riyadh (21:30 UTC the day before) today is the Riyadh day', async () => {
      const user = await shopper('sch-mid-01');
      clock.set(new Date('2027-03-09T21:30:00Z'));

      const days = await daysOf(user, 'pickup');

      expect(days[0]?.date).toBe(D0);
      expect(firstAvailable(days)).toBe(D0);
    });

    it('MID-02: at 23:59 Riyadh (20:59 UTC) today is still the day before, past its cut-off', async () => {
      const user = await shopper('sch-mid-02');
      clock.set(new Date('2027-03-09T20:59:00Z'));

      const days = await daysOf(user, 'pickup');

      expect(days[0]).toMatchObject({ date: day(-1), reason: 'PAST_CUTOFF' });
      expect(firstAvailable(days)).toBe(D0);
    });
  });

  describe('a mixed cart', () => {
    it('MIX-01: ready meat with carcass at 11:00 takes the later earliest day (carcass), in either order', async () => {
      at(`${D0}T11:00`);

      expect(firstAvailable(await serviceDays(['ready_meat']))).toBe(day(0));
      expect(firstAvailable(await serviceDays(['carcass']))).toBe(day(2));
      expect(firstAvailable(await serviceDays(['ready_meat', 'carcass']))).toBe(
        day(2),
      );
      expect(firstAvailable(await serviceDays(['carcass', 'ready_meat']))).toBe(
        day(2),
      );
    });
  });

  describe('the booking horizon', () => {
    it.each(['delivery', 'pickup'] as const)(
      'HOR-01: with the default 14 the %s days run from today to today + 13, the last one open',
      async (method) => {
        const user = await shopper(`sch-hor-01-${method}`);

        const days = await daysOf(user, method);

        expect(days.map((d) => d.date)).toEqual(
          Array.from({ length: 14 }, (_, n) => day(n)),
        );
        expect(days.at(-1)).toMatchObject({ date: day(13), isAvailable: true });
        expect(days.every((d) => d.reason !== 'VENDOR_CLOSED')).toBe(true);
      },
    );

    it('HOR-02: today + 13 can be chosen; today + 14 is DAY_NOT_AVAILABLE OUTSIDE_HORIZON', async () => {
      const user = await shopper('sch-hor-02');

      await choosePickup(user, day(13)).expect(200);
      const outside = await choosePickup(user, day(14)).expect(409);

      expect(outside.body).toMatchObject({
        code: 'DAY_NOT_AVAILABLE',
        details: { reason: 'OUTSIDE_HORIZON' },
      });
    });

    it('HOR-03: a horizon of 7 lists today to today + 6; today + 7 is OUTSIDE_HORIZON', async () => {
      await configure({ bookingHorizonDays: 7 });
      const user = await shopper('sch-hor-03');

      const days = await daysOf(user, 'pickup');
      const outside = await choosePickup(user, day(7)).expect(409);

      expect(days.map((d) => d.date)).toEqual(
        Array.from({ length: 7 }, (_, n) => day(n)),
      );
      expect(outside.body).toMatchObject({
        code: 'DAY_NOT_AVAILABLE',
        details: { reason: 'OUTSIDE_HORIZON' },
      });
    });

    it('HOR-04: lead days as long as the horizon leave no day to choose', async () => {
      await configure({
        cutoffs: { readyMeat: { time: '12:00', leadDays: 14 } },
      });
      const user = await shopper('sch-hor-04');

      const days = await daysOf(user, 'pickup');

      expect(days).toHaveLength(14);
      expect(days.every((d) => d.reason === 'PAST_CUTOFF')).toBe(true);
    });
  });

  describe('closed days by scope', () => {
    const closed = (scope: string) => ({
      closedDays: [
        { date: day(1), scope, reasonAr: 'إجازة', reasonEn: 'Holiday' },
      ],
    });

    it.each([
      ['CLS-01', 'both', 'CLOSED', 'CLOSED'],
      ['CLS-02', 'delivery', 'CLOSED', null],
      ['CLS-03', 'pickup', null, 'CLOSED'],
    ] as const)(
      '%s: a day closed for %s: delivery %s, pickup %s',
      async (_id, scope, delivery, pickup) => {
        await configure(closed(scope));
        const user = await shopper(`sch-${_id}`);

        const deliveryDays = await daysOf(user, 'delivery');
        const pickupDays = await daysOf(user, 'pickup');

        expect(reasonOn(deliveryDays, day(1))).toBe(delivery);
        expect(reasonOn(pickupDays, day(1))).toBe(pickup);
        expect(reasonOn(deliveryDays, day(2))).toBeNull();
      },
    );

    it('CLS-04: choosing a closed day is DAY_NOT_AVAILABLE with reason CLOSED', async () => {
      await configure(closed('pickup'));
      const user = await shopper('sch-cls-04');

      const res = await choosePickup(user, day(1)).expect(409);

      expect(res.body).toMatchObject({
        code: 'DAY_NOT_AVAILABLE',
        details: { reason: 'CLOSED' },
      });
    });
  });

  describe('daily capacity', () => {
    /** Sets a limit through the admin capacity routes: the vendor's daily one, or one day's. */
    const setLimit = (path: string, body: object) =>
      catalog.http
        .put(`/v1/admin/vendors/${vendorId}/capacity${path}`)
        .set(...bearer(admin))
        .send(body)
        .expect(200);

    it('CAP-01: a day booked to the vendor’s own limit is FULL, and choosing it is DAY_FULL', async () => {
      await setLimit('', { ordersPerDay: 2, carcassesPerDay: null });
      await placedOn('sch-cap-01-a', day(2));
      await placedOn('sch-cap-01-b', day(2));
      const user = await shopper('sch-cap-01');

      const days = await daysOf(user, 'pickup');
      const res = await choosePickup(user, day(2)).expect(409);

      expect(reasonOn(days, day(2))).toBe('FULL');
      expect(reasonOn(days, day(3))).toBeNull();
      expect(codeOf(res.body)).toBe('DAY_FULL');
    });

    it('CAP-02: one place left (1 of 2 booked) is still available', async () => {
      await setLimit(`/${day(2)}`, { ordersLimit: 2, carcassesLimit: null });
      await placedOn('sch-cap-02-a', day(2));
      const user = await shopper('sch-cap-02');

      const days = await daysOf(user, 'pickup');

      expect(reasonOn(days, day(2))).toBeNull();
      await choosePickup(user, day(2)).expect(200);
    });

    it('CAP-03: the default limit counts placed orders: the last place goes, then FULL and DAY_FULL at placing', async () => {
      await configure({ defaultOrdersPerDay: 1 });
      const late = await shopper('sch-cap-03-late');
      await choosePickup(late, day(0)).expect(200);

      await placedOn('sch-cap-03-first', day(0));
      const days = await daysOf(late, 'pickup');
      const refused = await checkout.place(late).expect(409);

      expect(reasonOn(days, day(0))).toBe('FULL');
      expect(codeOf(refused.body)).toBe('DAY_FULL');
    });

    it('CAP-04: carcasses past the default carcass limit are DAY_FULL; up to it they are taken', async () => {
      const transactions = app.get(TransactionRunner);
      const capacity = app.get(CapacityService);
      const reserve = (carcasses: number) =>
        transactions
          .run(() => capacity.reserve({ vendorId, date: day(3), carcasses }))
          .then(
            () => 'reserved',
            (error: unknown) =>
              error instanceof AppError ? error.code : 'other',
          );

      expect(await reserve(11)).toBe('DAY_FULL');
      expect(await reserve(10)).toBe('reserved');
      expect(await reserve(1)).toBe('DAY_FULL');
    });

    it('CAP-05: a cash order the vendor rejects frees its place on the day', async () => {
      await configure({ defaultOrdersPerDay: 1 });
      const order = await placedOn('sch-cap-05', day(1));
      const next = await shopper('sch-cap-05-next');
      expect(reasonOn(await daysOf(next, 'pickup'), day(1))).toBe('FULL');

      await app
        .get(TransitionOrderUseCase)
        .execute(
          order.id,
          'cancelled',
          { type: 'vendor', id: owner.userId, vendorId },
          'نفد المخزون',
        );

      expect(reasonOn(await daysOf(next, 'pickup'), day(1))).toBeNull();
      await choosePickup(next, day(1)).expect(200);
    });
  });

  describe('ordering paused', () => {
    const paused = {
      isPaused: true,
      pauseMessageAr: 'متوقفين للجرد',
      pauseMessageEn: 'Stock count',
    };
    const pausedBody = {
      code: 'ORDERING_PAUSED',
      details: { messageAr: 'متوقفين للجرد', messageEn: 'Stock count' },
    };

    it('PAU-01: the days route is ORDERING_PAUSED with the admin’s message, and answers again once resumed', async () => {
      const user = await shopper('sch-pau-01');
      await configure(paused);

      const res = await daysRoute(user, 'pickup').expect(409);
      await configure({});

      expect(res.body).toMatchObject(pausedBody);
      expect(firstAvailable(await daysOf(user, 'pickup'))).toBe(day(0));
    });

    it('PAU-02: choosing a day is ORDERING_PAUSED', async () => {
      const user = await shopper('sch-pau-02');
      await configure(paused);

      const res = await choosePickup(user, day(0)).expect(409);

      expect(res.body).toMatchObject(pausedBody);
    });

    it('PAU-03: placing an order with a day already chosen is ORDERING_PAUSED', async () => {
      const user = await shopper('sch-pau-03');
      await choosePickup(user, day(0)).expect(200);
      await configure(paused);

      const res = await checkout.place(user).expect(409);

      expect(res.body).toMatchObject(pausedBody);
      expect(await prisma.order.count({ where: { userId: user.userId } })).toBe(
        0,
      );
    });
  });

  describe('a day that is not available', () => {
    it('DNA-01: choosing today after its cut-off is DAY_NOT_AVAILABLE with reason PAST_CUTOFF', async () => {
      const user = await shopper('sch-dna-01');
      at(`${D0}T12:01`);

      const res = await choosePickup(user, day(0)).expect(409);

      expect(res.body).toMatchObject({
        code: 'DAY_NOT_AVAILABLE',
        details: { reason: 'PAST_CUTOFF' },
      });
    });

    it('DNA-02: a day chosen at 11:00 and placed at 12:01 is refused at placing: PAST_CUTOFF', async () => {
      const user = await shopper('sch-dna-02');
      at(`${D0}T11:00`);
      await choosePickup(user, day(0)).expect(200);
      at(`${D0}T12:01`);

      const res = await checkout.place(user).expect(409);

      expect(res.body).toMatchObject({
        code: 'DAY_NOT_AVAILABLE',
        details: { reason: 'PAST_CUTOFF' },
      });
    });
  });
});
