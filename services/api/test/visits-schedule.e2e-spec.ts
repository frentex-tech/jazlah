import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Slot = { start: string; end: string; capacity: number };
type Overrides = {
  weekdays: { weekday: string; closed: boolean; slots: Slot[] }[];
  dates: {
    date: string;
    closed: boolean;
    slots: Slot[];
    keptBookings: number;
  }[];
  defaults: Record<string, Slot[]>;
};
type SlotDay = {
  date: string;
  closed: boolean;
  slots: (Slot & { remaining: number; available: boolean })[];
};
type CalendarDay = {
  date: string;
  source: string;
  closed: boolean;
  slots: (Slot & { booked: number; remaining: number })[];
  keptBookings: number;
  bookings: number;
};

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const FARM = {
  latitude: 24.7136,
  longitude: 46.6753,
  address: 'مزرعة الخير، طريق الثمامة، الرياض',
  instructions: { ar: 'ادخل من البوابة الشرقية', en: 'Use the east gate.' },
};

/**
 * The visit schedule end to end (VIS-API-1 part A, docs/contracts/v11-part5/visits.md):
 * the admin settings and vendor switch (open while the flag is off), the vendor settings,
 * overrides and calendar, the public vendors and slots (VIS-2, VIS-5, VIS-8, VIS-10 and
 * VIS-11 for these routes). Writes the `visits` flag and the visit settings singleton
 * (restored afterwards), so it belongs in the serial phase; it deletes its overrides,
 * bookings and audit rows.
 */
describe('Visit schedule (e2e)', () => {
  const clock = new TestClock();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let admin: TestUser;
  let customer: TestUser;
  let other: TestUser;
  let owner: TestUser;
  let vendorId: string;
  let otherOwner: TestUser;
  let otherVendorId: string;
  let savedFlag: unknown;
  let savedSettings: Awaited<
    ReturnType<PrismaService['visitSettings']['findFirstOrThrow']>
  >;
  let today: string;

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const setFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object('visits'::text, ${on}::boolean)
    WHERE "singleton"`;
  const day = (offset: number) => RiyadhCalendar.addDays(today, offset);
  const weekdayOf = (date: string) =>
    WEEKDAYS[RiyadhCalendar.dayOfWeek(date)] ?? 'sun';
  const get = async <T>(path: string, user: TestUser | null = owner) => {
    const req = http().get(path);
    return (
      await (user === null ? req : req.set('Authorization', as(user))).expect(
        200,
      )
    ).body as T;
  };
  const overrides = () => get<Overrides>('/v1/vendor/visit-slots/overrides');
  const publicDays = async (from: string, to: string) =>
    (
      await get<{ days: SlotDay[] }>(
        `/v1/public/vendors/${vendorId}/visit-slots?from=${from}&to=${to}`,
        null,
      )
    ).days;

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: CLOCK, useValue: clock },
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
      ],
    });
    prisma = app.get(PrismaService);
    clock.keepClearOfDayChanges(1);
    today = RiyadhCalendar.dateOf(clock.now());
    vendors = new VendorJourney(app, sms, storage);
    ({ vendorId, owner, admin } = await vendors.approvedVendor('visits-a'));
    ({ vendorId: otherVendorId, owner: otherOwner } =
      await vendors.approvedVendor('visits-b'));
    customer = await vendors.customer('visits-customer');
    other = await vendors.customer('visits-other');
    const operations = await prisma.operationsSettings.findFirstOrThrow({
      where: { singleton: true },
    });
    savedFlag = (operations.features as Record<string, unknown>).visits;
    savedSettings = await prisma.visitSettings.findFirstOrThrow({
      where: { singleton: true },
    });
  });

  afterAll(async () => {
    const ids = [vendorId, otherVendorId];
    await prisma.visitBooking.deleteMany({ where: { vendorId: { in: ids } } });
    await prisma.visitSlotLoad.deleteMany({ where: { vendorId: { in: ids } } });
    await prisma.vendorVisitOverride.deleteMany({
      where: { vendorId: { in: ids } },
    });
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: [...ids, savedSettings.id] } },
    });
    await prisma.visitSettings.update({
      where: { id: savedSettings.id },
      data: {
        defaultSlots: savedSettings.defaultSlots ?? {},
        maxVisitorsPerBooking: savedSettings.maxVisitorsPerBooking,
        bookingHorizonDays: savedSettings.bookingHorizonDays,
        minLeadMinutes: savedSettings.minLeadMinutes,
        depositPayHours: savedSettings.depositPayHours,
      },
    });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = CASE WHEN ${savedFlag === undefined}
        THEN "features" - 'visits'
        ELSE "features" || jsonb_build_object('visits'::text, ${savedFlag === true}::boolean) END
      WHERE "singleton"`;
    await vendors.cleanUp();
    await app.close();
  });

  describe('with the visits flag off (VIS-5)', () => {
    beforeAll(() => setFlag(false));

    it('refuses the public and vendor routes with FEATURE_DISABLED', async () => {
      for (const [path, user] of [
        ['/v1/public/visit-vendors', null],
        [`/v1/public/vendors/${vendorId}/visit-slots`, null],
        ['/v1/vendor/visit-settings', owner],
        ['/v1/vendor/visit-slots/overrides', owner],
        [`/v1/vendor/visit-slots?from=${today}&to=${today}`, owner],
      ] as const) {
        const req = http().get(path);
        const res = await (
          user === null ? req : req.set('Authorization', as(user))
        ).expect(404);
        expect(res.body).toMatchObject({
          code: 'FEATURE_DISABLED',
          details: { feature: 'visits' },
        });
      }
      const write = await http()
        .put('/v1/vendor/visit-slots/weekdays/sat')
        .set('Authorization', as(owner))
        .send({})
        .expect(404);
      expect(write.body).toMatchObject({ code: 'FEATURE_DISABLED' });
    });

    it('keeps the admin settings, vendor list and switch open (VIS-11 for settings)', async () => {
      const settings = await get<{ defaultSlots: object }>(
        '/v1/admin/visits/settings',
        admin,
      );
      expect(settings).toMatchObject({
        maxVisitorsPerBooking: expect.any(Number) as unknown,
        defaultSlots: expect.objectContaining({
          fri: expect.any(Array) as unknown,
        }) as unknown,
      });
      const body = { ...settings, minLeadMinutes: 0, bookingHorizonDays: 30 };
      const saved = await http()
        .put('/v1/admin/visits/settings')
        .set('Authorization', as(admin))
        .send(body)
        .expect(200);
      expect(saved.body).toEqual(body);
      expect(saved.body).toEqual(await get('/v1/admin/visits/settings', admin));
      const bad = await http()
        .put('/v1/admin/visits/settings')
        .set('Authorization', as(admin))
        .send({
          ...body,
          defaultSlots: {
            ...body.defaultSlots,
            sun: [{ start: '09:00', end: '09:10', capacity: 5 }],
          },
        })
        .expect(400);
      expect(bad.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'defaultSlots.sun', constraints: ['quarterHour'] }],
      });

      const switched = await http()
        .put(`/v1/admin/vendors/${vendorId}/visits`)
        .set('Authorization', as(admin))
        .send({ visitsEnabled: true, visitFeeHalalas: 5000, farm: FARM })
        .expect(200);
      expect(switched.body).toEqual({
        vendorId,
        visitsEnabled: true,
        visitFeeHalalas: 5000,
        feeCreditAvailable: false,
        farm: {
          ...FARM,
          phone: null,
          directionsUrl:
            'https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753',
        },
        offered: true,
      });
      const list = await get<{ items: { vendorId: string }[] }>(
        '/v1/admin/visits/vendors?visitsEnabled=true&limit=50',
        admin,
      );
      expect(list.items).toContainEqual({
        ...(switched.body as object),
        name: expect.any(Object) as unknown,
        isPlatform: false,
        status: 'active',
      });
      await http()
        .put(`/v1/admin/vendors/${otherVendorId}/visits`)
        .set('Authorization', as(admin))
        .send({ visitsEnabled: false })
        .expect(200);
      await http()
        .put('/v1/admin/vendors/00000000-0000-4000-8000-000000000000/visits')
        .set('Authorization', as(admin))
        .send({ visitsEnabled: true })
        .expect(404);
    });
  });

  describe('with the visits flag on', () => {
    beforeAll(() => setFlag(true));

    it('guards the vendor routes (VIS-8)', async () => {
      for (const send of [
        () => http().get('/v1/vendor/visit-slots/overrides'),
        () => http().get(`/v1/vendor/visit-slots?from=${today}&to=${today}`),
        () =>
          http().put('/v1/vendor/visit-settings').send({
            visitFeeHalalas: 0,
            feeCreditAvailable: false,
            farm: null,
          }),
        () =>
          http()
            .put('/v1/vendor/visit-slots/weekdays/sat')
            .send({ closed: true, slots: [] }),
      ]) {
        const res = await send()
          .set('Authorization', as(otherOwner))
          .expect(403);
        expect(res.body).toMatchObject({ code: 'VISITS_NOT_ENABLED' });
      }
      expect(await get('/v1/vendor/visit-settings', otherOwner)).toMatchObject({
        vendorId: otherVendorId,
        visitsEnabled: false,
      });
      await http()
        .get('/v1/vendor/visit-settings')
        .set('Authorization', as(customer))
        .expect(403);
    });

    it('saves the vendor settings, answering the next GET (VIS-11)', async () => {
      const saved = await http()
        .put('/v1/vendor/visit-settings')
        .set('Authorization', as(owner))
        .send({
          visitFeeHalalas: 2500,
          feeCreditAvailable: true,
          farm: {
            latitude: FARM.latitude,
            longitude: FARM.longitude,
            address: FARM.address,
          },
        })
        .expect(200);
      expect(saved.body).toEqual(await get('/v1/vendor/visit-settings'));
      expect(saved.body).toMatchObject({
        visitFeeHalalas: 2500,
        farm: { instructions: FARM.instructions, phone: null },
      });
      const outside = await http()
        .put('/v1/vendor/visit-settings')
        .set('Authorization', as(owner))
        .send({
          visitFeeHalalas: 2500,
          feeCreditAvailable: true,
          farm: { latitude: 40, longitude: FARM.longitude, address: null },
        })
        .expect(400);
      expect(outside.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    });

    it('lists the vendor publicly with no instructions or phone', async () => {
      const page = await get<{ items: Record<string, unknown>[] }>(
        '/v1/public/visit-vendors?limit=50',
        null,
      );
      const item = page.items.find((each) => each.id === vendorId);
      expect(item).toMatchObject({
        visitFeeHalalas: 2500,
        feeCreditAvailable: true,
        coverImageUrl: null,
        farm: { instructions: null, phone: null },
      });
      expect(page.items.some((each) => each.id === otherVendorId)).toBe(false);
      await http()
        .get(`/v1/public/vendors/${otherVendorId}/visit-slots`)
        .expect(404);
      await http()
        .get(
          '/v1/public/vendors/00000000-0000-4000-8000-000000000000/visit-slots',
        )
        .expect(404);
    });

    it('closes a date, replaces a weekday and restores it (VIS-2, VIS-11)', async () => {
      // The default template has no Friday slots, so a Friday is closed already.
      const closedDay = weekdayOf(day(3)) === 'fri' ? day(4) : day(3);
      const nextDay = RiyadhCalendar.addDays(closedDay, 1);
      const before = await publicDays(closedDay, nextDay);
      expect(before[0]?.closed).toBe(false);

      const closed = await http()
        .put(`/v1/vendor/visit-slots/dates/${closedDay}`)
        .set('Authorization', as(owner))
        .send({ closed: true, slots: [] })
        .expect(200);
      expect(closed.body).toEqual(await overrides());
      const slot = { start: '07:15', end: '08:45', capacity: 7 };
      const weekday = weekdayOf(nextDay);
      const replaced = await http()
        .put(`/v1/vendor/visit-slots/weekdays/${weekday}`)
        .set('Authorization', as(owner))
        .send({ closed: false, slots: [slot] })
        .expect(200);
      expect(replaced.body).toEqual(await overrides());
      expect(replaced.body).toMatchObject({
        weekdays: [{ weekday, closed: false, slots: [slot] }],
        dates: [{ date: closedDay, closed: true, slots: [], keptBookings: 0 }],
      });

      expect(await publicDays(closedDay, nextDay)).toEqual([
        { date: closedDay, closed: true, slots: [] },
        {
          date: nextDay,
          closed: false,
          slots: [{ ...slot, remaining: 7, available: true }],
        },
      ]);
      const calendar = await get<{ days: CalendarDay[] }>(
        `/v1/vendor/visit-slots?from=${closedDay}&to=${nextDay}`,
      );
      expect(calendar.days.map((each) => [each.source, each.closed])).toEqual([
        ['date', true],
        ['weekday', false],
      ]);

      const restored = await http()
        .delete(`/v1/vendor/visit-slots/weekdays/${weekday}`)
        .set('Authorization', as(owner))
        .expect(200);
      expect(restored.body).toEqual(await overrides());
      expect((await publicDays(nextDay, nextDay))[0]).toEqual(before[1]);
      await http()
        .delete(`/v1/vendor/visit-slots/dates/${closedDay}`)
        .set('Authorization', as(owner))
        .expect(200);
      expect(await publicDays(closedDay, closedDay)).toEqual([before[0]]);
      expect(
        await prisma.auditLog.count({
          where: {
            entityId: vendorId,
            action: { startsWith: 'visits.override.' },
          },
        }),
      ).toBe(4);
    });

    it('refuses bad slot lists and dates outside the horizon', async () => {
      const bad = await http()
        .put('/v1/vendor/visit-slots/weekdays/sat')
        .set('Authorization', as(owner))
        .send({ closed: false, slots: [] })
        .expect(400);
      expect(bad.body).toMatchObject({
        details: [{ field: 'slots', constraints: ['openWithoutSlots'] }],
      });
      const far = await http()
        .put(`/v1/vendor/visit-slots/dates/${day(31)}`)
        .set('Authorization', as(owner))
        .send({ closed: true, slots: [] })
        .expect(400);
      expect(far.body).toMatchObject({
        details: [{ field: 'date', constraints: ['dateRange'] }],
      });
      const span = await http()
        .get(
          `/v1/public/vendors/${vendorId}/visit-slots?from=${today}&to=${day(31)}`,
        )
        .expect(400);
      expect(span.body).toMatchObject({
        details: [{ field: 'to', constraints: ['maxRange'] }],
      });
    });

    it('keeps the bookings of a closed day (VIS-10)', async () => {
      const date = day(5);
      const startsAt = (minute: number) =>
        new Date(RiyadhCalendar.startOf(date).getTime() + minute * 60_000);
      const booking = (
        userId: string,
        startMinute: number,
        status: string,
      ) => ({
        userId,
        vendorId,
        date: new Date(`${date}T00:00:00.000Z`),
        startMinute,
        endMinute: startMinute + 60,
        startsAt: startsAt(startMinute),
        endsAt: startsAt(startMinute + 60),
        visitors: 2,
        status,
        feeHalalas: 0,
        feeCreditAvailable: false,
        bookedAt: status === 'pending_payment' ? null : clock.now(),
      });
      await prisma.visitBooking.createMany({
        data: [
          booking(customer.userId, 540, 'booked'),
          booking(other.userId, 540, 'pending_payment'),
          booking(customer.userId, 960, 'cancelled'),
        ],
      });
      await prisma.visitSlotLoad.create({
        data: {
          vendorId,
          date: new Date(`${date}T00:00:00.000Z`),
          startMinute: 540,
          visitorsBooked: 4,
        },
      });
      const closed = await http()
        .put(`/v1/vendor/visit-slots/dates/${date}`)
        .set('Authorization', as(owner))
        .send({ closed: true, slots: [] })
        .expect(200);
      expect((closed.body as Overrides).dates).toContainEqual({
        date,
        closed: true,
        slots: [],
        keptBookings: 2,
      });
      const calendar = await get<{ days: CalendarDay[] }>(
        `/v1/vendor/visit-slots?from=${date}&to=${date}`,
      );
      expect(calendar.days).toEqual([
        {
          date,
          source: 'date',
          closed: true,
          slots: [],
          keptBookings: 2,
          bookings: 1,
        },
      ]);
      expect(
        await prisma.visitBooking.count({
          where: { vendorId, status: { in: ['booked', 'pending_payment'] } },
        }),
      ).toBe(2);
      await http()
        .delete(`/v1/vendor/visit-slots/dates/${date}`)
        .set('Authorization', as(owner))
        .expect(200);
      const open = await get<{ days: CalendarDay[] }>(
        `/v1/vendor/visit-slots?from=${date}&to=${date}`,
      );
      const morning = open.days[0]?.slots.find(
        (each) => each.start === '09:00',
      );
      if (morning !== undefined)
        expect(morning).toMatchObject({
          booked: 4,
          remaining: Math.max(0, morning.capacity - 4),
        });
    });

    it('lets orders-only staff read the visit vendors list but not change visit settings', async () => {
      const tag = Date.now().toString(36);
      const role = await prisma.staffRole.create({
        data: {
          nameAr: `دور ${tag}`,
          nameEn: `Role ${tag}`,
          permissions: ['orders'],
        },
      });
      try {
        const phone = vendors.phone('visits-orders-staff');
        const user = await vendors.signIn(phone, 'customer');
        await prisma.userAccess.create({
          data: { userId: user.userId, audience: 'admin' },
        });
        await prisma.staffMember.create({
          data: { userId: user.userId, name: `Staff ${tag}`, roleId: role.id },
        });
        const staff = await vendors.signIn(phone, 'admin');

        await http()
          .get('/v1/admin/visits/vendors')
          .set('Authorization', as(staff))
          .expect(200);
        const denied = await http()
          .put(`/v1/admin/vendors/${vendorId}/visits`)
          .set('Authorization', as(staff))
          .send({ visitsEnabled: true })
          .expect(403);
        expect((denied.body as { code: string }).code).toBe(
          'PERMISSION_DENIED',
        );
        await http()
          .get('/v1/admin/visits/settings')
          .set('Authorization', as(staff))
          .expect(403);
      } finally {
        await prisma.staffMember.deleteMany({ where: { roleId: role.id } });
        await prisma.staffRole.delete({ where: { id: role.id } });
      }
    });
  });
});
