import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Name = { ar: string; en: string };
type SlotBody = { id: string; start: string; end: string; capacity: number };
type DayBody = {
  date: string;
  label: Name;
  hijriDay: number;
  methods: string;
  cookingAllowed: boolean;
  allowedCuts: { id: string; name: Name }[];
  slots: SlotBody[];
  capacity: number;
};
type SeasonBody = {
  id: string;
  hijriYear: number;
  isActive: boolean;
  phase: string;
  bookingOpensAt: string;
  earlyBookingEndsAt: string | null;
  lastBookingDate: string;
  eidDate: string;
  cancelUntilHoursBefore: number;
  days: DayBody[];
  updatedAt: string;
  updatedBy: { id: string; name: string };
};
type ErrorBody = {
  code: string;
  details?: unknown;
};
type SlotInput = { start: string; end: string; capacity: number };
type DayInput = {
  date: string;
  methods: string;
  cookingAllowed: boolean;
  allowedCutIds: string[];
  slots: SlotInput[];
};

/** The season's tables, parents first (contract §7). */
const SEASON_TABLES = [
  'adha_seasons',
  'adha_days',
  'adha_slots',
  'adha_slot_bookings',
] as const;

/** Before the season opens: every day of the season is ahead. */
const APRIL = new Date('2027-04-01T09:00:00.000Z');

const LABELS: Record<string, { hijriDay: number; label: Name }> = {
  '2027-05-16': { hijriDay: 10, label: { ar: 'يوم العيد', en: 'Eid day' } },
  '2027-05-17': {
    hijriDay: 11,
    label: { ar: 'أول أيام التشريق', en: '1st day of Tashreeq' },
  },
  '2027-05-18': {
    hijriDay: 12,
    label: { ar: 'ثاني أيام التشريق', en: '2nd day of Tashreeq' },
  },
  '2027-05-19': {
    hijriDay: 13,
    label: { ar: 'ثالث أيام التشريق', en: '3rd day of Tashreeq' },
  },
};

/**
 * The Eid al-Adha season, admin and public reads (ADH-API-1 #131, contract
 * docs/contracts/v11-part3/adha.md §1, §2, §3.1, §4.5): the `adha` flag, the singleton
 * season's PUT (labels, capacities, ordering, validation, slot identity, refusals over
 * bookings), activate and deactivate (audited once), the computed phase on a fixed
 * clock, the roles, the cutting-style picker and COD never allowed for `adha`. Writes the
 * `adha` flag on the shared settings row: serial phase. A season saved before the suite
 * is put back as it was; every test starts with no season.
 */
describe('Adha season (e2e)', () => {
  const clock = new TestClock();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  let customer: TestUser;
  let vendorId: string;
  /** Two active cutting styles (oldest first) and an inactive one. */
  let cuts: { id: string; name: Name }[];
  let inactiveCutId: string;
  const tag = randomUUID().slice(0, 8);
  const savedSeason: Record<string, unknown[]> = {};
  let savedFeatures: unknown = {};
  let savedCodTypes: string[] = [];
  const staffIds: string[] = [];
  const roleIds: string[] = [];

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
    journey = new VendorJourney(app, sms, storage);
    const settings = await prisma.operationsSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
    savedFeatures = settings.features ?? {};
    savedCodTypes = settings.codAllowedOrderTypes;
    for (const table of SEASON_TABLES)
      savedSeason[table] = (
        await prisma.$queryRawUnsafe<{ row: unknown }[]>(
          `SELECT to_jsonb(t) AS row FROM "${table}" t`,
        )
      ).map(({ row }) => row);
    await setFlag(true);
    admin = await journey.admin();
    customer = await journey.customer('adha');
    vendorId = (await journey.approvedVendor('adha')).vendorId;
    cuts = [];
    for (const [ar, en] of [
      ['أرباع', 'Quarters'],
      ['تفصيل ثلاجة', 'Fridge cut'],
    ]) {
      const row = await prisma.cuttingStyle.create({
        data: { nameAr: `${ar} ${tag}`, nameEn: `${en} ${tag}` },
      });
      cuts.push({ id: row.id, name: { ar: row.nameAr, en: row.nameEn } });
    }
    inactiveCutId = (
      await prisma.cuttingStyle.create({
        data: {
          nameAr: `مفروم ${tag}`,
          nameEn: `Minced ${tag}`,
          isActive: false,
        },
      })
    ).id;
  });

  beforeEach(async () => {
    clock.set(APRIL);
    await removeSeason();
  });

  afterAll(async () => {
    if (app === undefined) return;
    await removeSeason();
    for (const table of SEASON_TABLES)
      for (const row of savedSeason[table] ?? [])
        await prisma.$executeRawUnsafe(
          `INSERT INTO "${table}" SELECT * FROM jsonb_populate_record(NULL::"${table}", $1::jsonb)`,
          JSON.stringify(row),
        );
    await prisma.auditLog.deleteMany({
      where: {
        actorId: admin?.userId,
        OR: [
          { action: { startsWith: 'adha.' } },
          { action: { startsWith: 'staff.' } },
          { action: { startsWith: 'settings.' } },
        ],
      },
    });
    await prisma.staffMember.deleteMany({ where: { id: { in: staffIds } } });
    await prisma.staffRole.deleteMany({ where: { id: { in: roleIds } } });
    await prisma.cuttingStyle.deleteMany({
      where: { nameEn: { endsWith: tag } },
    });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb,
        "cod_allowed_order_types" = ${savedCodTypes}
      WHERE "singleton"`;
    await journey.cleanUp();
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const setFlag = (on: boolean) =>
    prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = jsonb_set("features", '{adha}', ${on ? 'true' : 'false'}::jsonb)
      WHERE "singleton"`;

  /** Deletes every season row, children first, in one transaction. */
  const removeSeason = () =>
    prisma.$transaction(
      [...SEASON_TABLES]
        .reverse()
        .map((table) => prisma.$executeRawUnsafe(`DELETE FROM "${table}"`)),
    );

  const day = (date: string, overrides: Partial<DayInput> = {}): DayInput => ({
    date,
    methods: 'both',
    cookingAllowed: false,
    allowedCutIds: cuts.map(({ id }) => id),
    slots: [{ start: '08:00', end: '14:00', capacity: 40 }],
    ...overrides,
  });

  /** The contract's §2.2 body, with the real cutting styles. */
  const body = (overrides: Record<string, unknown> = {}) => ({
    hijriYear: 1448,
    bookingOpensAt: '2027-04-25T21:00:00.000Z',
    earlyBookingEndsAt: '2027-05-05T20:59:59.000Z',
    lastBookingDate: '2027-05-15',
    eidDate: '2027-05-16',
    cancelUntilHoursBefore: 48,
    days: [
      day('2027-05-16', {
        slots: [
          { start: '07:00', end: '11:00', capacity: 30 },
          { start: '13:00', end: '17:00', capacity: 20 },
        ],
      }),
    ],
    ...overrides,
  });

  const put = (sent: object, user: TestUser = admin) =>
    http()
      .put('/v1/admin/adha-season')
      .set('Authorization', as(user))
      .send(sent);
  const get = (user: TestUser = admin) =>
    http().get('/v1/admin/adha-season').set('Authorization', as(user));
  const action = (name: 'activate' | 'deactivate') =>
    http()
      .post(`/v1/admin/adha-season/${name}`)
      .set('Authorization', as(admin));
  const saved = async (sent: object = body()) =>
    (await put(sent).expect(200)).body as SeasonBody;
  const slotOf = (season: SeasonBody, date: string, start: string) =>
    season.days
      .find((d) => d.date === date)
      ?.slots.find((s) => s.start === start);
  const auditCount = (action: string, entityId: string) =>
    prisma.auditLog.count({ where: { action, entityId } });

  /** A booking of `vendorId` in the slot, as place-order leaves it. */
  const book = (slotId: string, carcassesBooked: number) =>
    prisma.adhaSlotBooking.create({
      data: { slotId, vendorId, carcassesBooked },
    });

  /** Expects VALIDATION_FAILED naming `constraint` on a field matching `field`. */
  async function expectInvalid(
    sent: object,
    field: string | RegExp,
    constraint: string,
  ) {
    const res = await put(sent).expect(400);
    const error = res.body as ErrorBody & {
      details: { field: string; constraints: string[] }[];
    };
    expect(error.code).toBe('VALIDATION_FAILED');
    expect(error.details).toContainEqual({
      field:
        typeof field === 'string'
          ? field
          : (expect.stringMatching(field) as string),
      constraints: expect.arrayContaining([constraint]) as string[],
    });
  }

  it('answers FEATURE_DISABLED on every route while the adha flag is off', async () => {
    await setFlag(false);
    try {
      const auth = ['Authorization', as(admin)] as const;
      for (const res of [
        await http()
          .get('/v1/admin/adha-season')
          .set(...auth),
        await http()
          .put('/v1/admin/adha-season')
          .set(...auth)
          .send(body()),
        await http()
          .post('/v1/admin/adha-season/activate')
          .set(...auth),
        await http()
          .post('/v1/admin/adha-season/deactivate')
          .set(...auth),
        await http()
          .get('/v1/admin/adha-season/cutting-styles')
          .set(...auth),
        await http().get('/v1/public/adha-season'),
      ]) {
        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({
          code: 'FEATURE_DISABLED',
          details: { feature: 'adha' },
        });
      }
    } finally {
      await setFlag(true);
    }
  });

  it('answers NOT_FOUND to the admin before the first PUT', async () => {
    const res = await get().expect(404);
    expect((res.body as ErrorBody).code).toBe('NOT_FOUND');
  });

  it('answers NOT_FOUND publicly with no season, and with an inactive one', async () => {
    const none = await http().get('/v1/public/adha-season').expect(404);
    expect((none.body as ErrorBody).code).toBe('NOT_FOUND');
    await saved();
    const inactive = await http().get('/v1/public/adha-season').expect(404);
    expect((inactive.body as ErrorBody).code).toBe('NOT_FOUND');
  });

  it('saves the whole season and answers what the next GET answers', async () => {
    const [quarters, fridge] = cuts;
    const res = await put(
      body({
        days: [
          day('2027-05-19', { methods: 'pickup' }),
          day('2027-05-16', {
            allowedCutIds: [quarters.id, fridge.id],
            slots: [
              { start: '13:00', end: '17:00', capacity: 20 },
              { start: '07:00', end: '11:00', capacity: 30 },
            ],
          }),
          day('2027-05-18', { cookingAllowed: true }),
          day('2027-05-17', {
            methods: 'delivery',
            cookingAllowed: true,
            allowedCutIds: [quarters.id],
          }),
        ],
      }),
    ).expect(200);
    const season = res.body as SeasonBody;
    expect((await get().expect(200)).body).toEqual(season);

    const slot = (start: string, end: string, capacity: number) => ({
      id: expect.any(String) as string,
      start,
      end,
      capacity,
    });
    expect(season).toEqual({
      id: expect.any(String) as string,
      hijriYear: 1448,
      isActive: false,
      phase: 'closed',
      bookingOpensAt: '2027-04-25T21:00:00.000Z',
      earlyBookingEndsAt: '2027-05-05T20:59:59.000Z',
      lastBookingDate: '2027-05-15',
      eidDate: '2027-05-16',
      cancelUntilHoursBefore: 48,
      days: [
        {
          date: '2027-05-16',
          ...LABELS['2027-05-16'],
          methods: 'both',
          cookingAllowed: false,
          allowedCuts: [quarters, fridge],
          slots: [slot('07:00', '11:00', 30), slot('13:00', '17:00', 20)],
          capacity: 50,
        },
        {
          date: '2027-05-17',
          ...LABELS['2027-05-17'],
          methods: 'delivery',
          cookingAllowed: true,
          allowedCuts: [quarters],
          slots: [slot('08:00', '14:00', 40)],
          capacity: 40,
        },
        {
          date: '2027-05-18',
          ...LABELS['2027-05-18'],
          methods: 'both',
          cookingAllowed: true,
          allowedCuts: [quarters, fridge],
          slots: [slot('08:00', '14:00', 40)],
          capacity: 40,
        },
        {
          date: '2027-05-19',
          ...LABELS['2027-05-19'],
          methods: 'pickup',
          cookingAllowed: false,
          allowedCuts: [quarters, fridge],
          slots: [slot('08:00', '14:00', 40)],
          capacity: 40,
        },
      ],
      updatedAt: expect.any(String) as string,
      updatedBy: { id: admin.userId, name: expect.any(String) as string },
    });
    expect(await auditCount('adha.season.updated', season.id)).toBe(1);
  });

  it('refuses hijriYear outside 1440 to 1600 (min, max)', async () => {
    await expectInvalid(body({ hijriYear: 1439 }), 'hijriYear', 'min');
    await expectInvalid(body({ hijriYear: 1601 }), 'hijriYear', 'max');
  });

  it('refuses cancelUntilHoursBefore outside 0 to 168 (min, max)', async () => {
    await expectInvalid(
      body({ cancelUntilHoursBefore: -1 }),
      'cancelUntilHoursBefore',
      'min',
    );
    await expectInvalid(
      body({ cancelUntilHoursBefore: 169 }),
      'cancelUntilHoursBefore',
      'max',
    );
  });

  it('refuses a slot capacity outside 1 to 10000 (min, max)', async () => {
    const withCapacity = (capacity: number) =>
      body({
        days: [
          day('2027-05-16', {
            slots: [{ start: '07:00', end: '11:00', capacity }],
          }),
        ],
      });
    await expectInvalid(withCapacity(0), 'days.0.slots.0.capacity', 'min');
    await expectInvalid(withCapacity(10_001), 'days.0.slots.0.capacity', 'max');
  });

  it('refuses a slot that ends before it starts (endBeforeStart)', async () => {
    await expectInvalid(
      body({
        days: [
          day('2027-05-16', {
            slots: [{ start: '11:00', end: '07:00', capacity: 5 }],
          }),
        ],
      }),
      'days.0.slots.0.end',
      'endBeforeStart',
    );
  });

  it('refuses slots of one day that overlap (overlaps), and leaves the season unchanged', async () => {
    const before = await saved();
    await expectInvalid(
      body({
        days: [
          day('2027-05-16', {
            slots: [
              { start: '07:00', end: '11:00', capacity: 5 },
              { start: '10:00', end: '12:00', capacity: 5 },
            ],
          }),
        ],
      }),
      /^days\.0\.slots\.[01]$/,
      'overlaps',
    );
    expect((await get().expect(200)).body).toEqual(before);
  });

  it('refuses a day outside eidDate to eidDate + 3 (outsideEidDays)', async () => {
    await expectInvalid(
      body({ days: [day('2027-05-20')] }),
      'days.0.date',
      'outsideEidDays',
    );
    await expectInvalid(
      body({ lastBookingDate: '2027-05-14', days: [day('2027-05-15')] }),
      'days.0.date',
      'outsideEidDays',
    );
  });

  it('refuses a repeated day and a repeated cut (isNotRepeated)', async () => {
    await expectInvalid(
      body({ days: [day('2027-05-16'), day('2027-05-16')] }),
      /^days\.[01]\.date$/,
      'isNotRepeated',
    );
    await expectInvalid(
      body({
        days: [day('2027-05-16', { allowedCutIds: [cuts[0].id, cuts[0].id] })],
      }),
      'days.0.allowedCutIds',
      'isNotRepeated',
    );
  });

  it('refuses a new day in the past (notPast), and spares a day already saved', async () => {
    const sent = body({ days: [day('2027-05-16'), day('2027-05-17')] });
    await saved(sent);
    // Riyadh 2027-05-17 noon: the 16th is past.
    clock.set(new Date('2027-05-17T09:00:00.000Z'));
    // Days are matched by date, so the saved 16th is spared.
    await put(sent).expect(200);
    await removeSeason();
    await expectInvalid(sent, 'days.0.date', 'notPast');
  });

  it('refuses a lastBookingDate after the last season day (afterLastDay)', async () => {
    await expectInvalid(
      body({ lastBookingDate: '2027-05-17' }),
      'lastBookingDate',
      'afterLastDay',
    );
  });

  it('refuses booking times after the end of lastBookingDate in Riyadh (afterLastBookingDate)', async () => {
    // 2027-05-15T21:00Z is midnight starting the 16th in Riyadh.
    await expectInvalid(
      body({ earlyBookingEndsAt: '2027-05-15T21:00:00.000Z' }),
      'earlyBookingEndsAt',
      'afterLastBookingDate',
    );
    await expectInvalid(
      body({
        bookingOpensAt: '2027-05-15T21:00:00.000Z',
        earlyBookingEndsAt: null,
      }),
      'bookingOpensAt',
      'afterLastBookingDate',
    );
    // The last second of the 15th in Riyadh is allowed.
    await put(body({ earlyBookingEndsAt: '2027-05-15T20:59:59.000Z' })).expect(
      200,
    );
  });

  it('refuses a booking time without its time and zone, as a date alone would be read in UTC (QA ADH-F1)', async () => {
    const before = await saved();
    for (const at of ['2027-04-26', '2027-04-26T00:00:00']) {
      await expectInvalid(
        body({ bookingOpensAt: at }),
        'bookingOpensAt',
        'isISO8601',
      );
      await expectInvalid(
        body({ earlyBookingEndsAt: at }),
        'earlyBookingEndsAt',
        'isISO8601',
      );
    }
    expect((await get().expect(200)).body).toEqual(before);
    // Midnight in Riyadh, written with its zone, is the same instant as 21:00Z the day before.
    const opened = await saved(
      body({ bookingOpensAt: '2027-04-26T00:00:00+03:00' }),
    );
    expect(opened.bookingOpensAt).toBe('2027-04-25T21:00:00.000Z');
  });

  it('answers field and rule errors together, in one pass (QA ADH-F5)', async () => {
    const res = await put(
      body({
        hijriYear: 1439,
        days: [
          day('2027-05-25', {
            slots: [
              { start: '07:00', end: '11:00', capacity: 0 },
              { start: '10:00', end: '12:00', capacity: 5 },
            ],
          }),
        ],
      }),
    ).expect(400);
    const error = res.body as ErrorBody & {
      details: { field: string; constraints: string[] }[];
    };
    expect(error.code).toBe('VALIDATION_FAILED');
    expect(error.details).toEqual(
      expect.arrayContaining([
        { field: 'hijriYear', constraints: ['min'] },
        { field: 'days.0.slots.0.capacity', constraints: ['min'] },
        { field: 'days.0.date', constraints: ['outsideEidDays'] },
        { field: 'days.0.slots.1', constraints: ['overlaps'] },
      ]),
    );
  });

  it('refuses an array body at once (VALIDATION_FAILED, not a 500)', async () => {
    for (const sent of [[], [body()]])
      expect((await put(sent).expect(400)).body).toMatchObject({
        code: 'VALIDATION_FAILED',
      });
  });

  it('refuses an early booking end before booking opens (beforeBookingOpens)', async () => {
    await expectInvalid(
      body({ earlyBookingEndsAt: '2027-04-25T20:59:59.000Z' }),
      'earlyBookingEndsAt',
      'beforeBookingOpens',
    );
  });

  it('refuses an unknown cut and an inactive cut (unknownCut)', async () => {
    for (const id of [randomUUID(), inactiveCutId])
      await expectInvalid(
        body({
          days: [day('2027-05-16', { allowedCutIds: [cuts[0].id, id] })],
        }),
        'days.0.allowedCutIds',
        'unknownCut',
      );
  });

  it('keeps a slot id while its date and start stay, whatever its end and capacity', async () => {
    const first = await saved();
    const kept = slotOf(first, '2027-05-16', '07:00');
    const moved = slotOf(first, '2027-05-16', '13:00');
    const second = await saved(
      body({
        days: [
          day('2027-05-16', {
            slots: [
              { start: '07:00', end: '12:00', capacity: 35 },
              { start: '14:00', end: '17:00', capacity: 20 },
            ],
          }),
        ],
      }),
    );
    expect(slotOf(second, '2027-05-16', '07:00')).toEqual({
      id: kept?.id,
      start: '07:00',
      end: '12:00',
      capacity: 35,
    });
    expect(slotOf(second, '2027-05-16', '14:00')?.id).not.toBe(moved?.id);
    expect(second.id).toBe(first.id);
  });

  it('refuses dropping a booked slot or day (ADHA_SLOT_HAS_BOOKINGS) and changes nothing', async () => {
    const season = await saved(
      body({ days: [day('2027-05-16'), day('2027-05-17')] }),
    );
    await book(slotOf(season, '2027-05-17', '08:00')?.id ?? '', 3);
    for (const sent of [
      body({ days: [day('2027-05-16')] }),
      body({
        days: [
          day('2027-05-16'),
          day('2027-05-17', {
            slots: [{ start: '09:00', end: '14:00', capacity: 40 }],
          }),
        ],
      }),
    ]) {
      const res = await put(sent).expect(409);
      expect(res.body).toMatchObject({
        code: 'ADHA_SLOT_HAS_BOOKINGS',
        details: { date: '2027-05-17', start: '08:00', booked: 3 },
      });
    }
    expect((await get().expect(200)).body).toEqual(season);
  });

  it('refuses a capacity below one vendor’s bookings (ADHA_CAPACITY_BELOW_BOOKED)', async () => {
    const season = await saved(body({ days: [day('2027-05-16')] }));
    const slotId = slotOf(season, '2027-05-16', '08:00')?.id ?? '';
    await book(slotId, 5);
    const withCapacity = (capacity: number) =>
      body({
        days: [
          day('2027-05-16', {
            slots: [{ start: '08:00', end: '14:00', capacity }],
          }),
        ],
      });
    const res = await put(withCapacity(4)).expect(409);
    expect(res.body).toMatchObject({
      code: 'ADHA_CAPACITY_BELOW_BOOKED',
      details: {
        date: '2027-05-16',
        start: '08:00',
        capacity: 4,
        maxVendorBooked: 5,
      },
    });
    expect((await get().expect(200)).body).toEqual(season);
    const equal = (await put(withCapacity(5)).expect(200)).body as SeasonBody;
    expect(slotOf(equal, '2027-05-16', '08:00')).toMatchObject({
      id: slotId,
      capacity: 5,
    });
  });

  it('refuses to activate before any PUT (NOT_FOUND)', async () => {
    const res = await action('activate').expect(404);
    expect((res.body as ErrorBody).code).toBe('NOT_FOUND');
  });

  it('refuses to activate a season with no day (ADHA_SEASON_NO_DAYS)', async () => {
    await saved(body({ days: [] }));
    const res = await action('activate').expect(409);
    expect((res.body as ErrorBody).code).toBe('ADHA_SEASON_NO_DAYS');
  });

  it('refuses to activate when the last day is before today in Riyadh (ADHA_SEASON_ENDED)', async () => {
    await saved(body({ days: [day('2027-05-16'), day('2027-05-17')] }));
    // 2027-05-17T21:00Z is midnight starting the 18th in Riyadh.
    clock.set(new Date('2027-05-17T21:00:00.000Z'));
    const res = await action('activate').expect(409);
    expect((res.body as ErrorBody).code).toBe('ADHA_SEASON_ENDED');
    // On the last day itself it still activates.
    clock.set(new Date('2027-05-17T20:59:00.000Z'));
    await action('activate').expect(200);
  });

  it('activates once: the same answer as GET, and one audit entry when repeated', async () => {
    const season = await saved();
    const first = (await action('activate').expect(200)).body as SeasonBody;
    expect(first).toMatchObject({ id: season.id, isActive: true });
    expect((await get().expect(200)).body).toEqual(first);
    expect((await action('activate').expect(200)).body).toEqual(first);
    expect(await auditCount('adha.season.activated', season.id)).toBe(1);
  });

  it('deactivates once: the same answer as GET, and one audit entry when repeated', async () => {
    const season = await saved();
    await action('activate').expect(200);
    const first = (await action('deactivate').expect(200)).body as SeasonBody;
    expect(first).toMatchObject({
      id: season.id,
      isActive: false,
      phase: 'closed',
    });
    expect((await get().expect(200)).body).toEqual(first);
    expect((await action('deactivate').expect(200)).body).toEqual(first);
    expect(await auditCount('adha.season.deactivated', season.id)).toBe(1);
    await http().get('/v1/public/adha-season').expect(404);
  });

  it('refuses emptying the days of an active season (ADHA_SEASON_EMPTIED)', async () => {
    await saved();
    await action('activate').expect(200);
    const res = await put(body({ days: [] })).expect(409);
    expect((res.body as ErrorBody).code).toBe('ADHA_SEASON_EMPTIED');
    expect((await get().expect(200)).body).toMatchObject({
      isActive: true,
      days: [{ date: '2027-05-16' }],
    });
  });

  it('computes the phase from the clock, and shows it publicly without capacity', async () => {
    await saved();
    const active = (await action('activate').expect(200)).body as SeasonBody;
    const phaseAt = async (instant: string) => {
      clock.set(new Date(instant));
      const admin = (await get().expect(200)).body as SeasonBody;
      const shown = await http().get('/v1/public/adha-season').expect(200);
      expect(shown.body).toEqual({
        hijriYear: 1448,
        phase: admin.phase,
        bookingOpensAt: active.bookingOpensAt,
        earlyBookingEndsAt: active.earlyBookingEndsAt,
        lastBookingDate: active.lastBookingDate,
        eidDate: active.eidDate,
        cancelUntilHoursBefore: 48,
        days: active.days.map((d) => ({
          date: d.date,
          label: d.label,
          hijriDay: d.hijriDay,
          methods: d.methods,
          cookingAllowed: d.cookingAllowed,
          slots: d.slots.map(({ start, end }) => ({ start, end })),
        })),
      });
      return admin.phase;
    };
    expect(await phaseAt('2027-04-25T20:59:00.000Z')).toBe('closed');
    expect(await phaseAt('2027-04-25T21:00:00.000Z')).toBe('early');
    expect(await phaseAt('2027-05-05T20:58:00.000Z')).toBe('early');
    expect(await phaseAt('2027-05-05T21:00:00.000Z')).toBe('direct');
    // Riyadh 23:59 on lastBookingDate.
    expect(await phaseAt('2027-05-15T20:59:00.000Z')).toBe('direct');
    // Riyadh midnight after lastBookingDate.
    expect(await phaseAt('2027-05-15T21:00:00.000Z')).toBe('closed');

    clock.set(new Date('2027-05-01T09:00:00.000Z'));
    await action('deactivate').expect(200);
    expect((await get().expect(200)).body).toMatchObject({
      isActive: false,
      phase: 'closed',
    });
  });

  it('lets only admins with the settings area in', async () => {
    await saved();
    const member = async (permissions: string[]) => {
      const role = await prisma.staffRole.create({
        data: { nameAr: `دور ${tag}`, nameEn: `Role ${tag}`, permissions },
      });
      roleIds.push(role.id);
      const phone = journey.phone('adha-staff');
      const user = await journey.signIn(phone, 'customer');
      await prisma.userAccess.create({
        data: { userId: user.userId, audience: 'admin' },
      });
      const staff = await prisma.staffMember.create({
        data: { userId: user.userId, name: `موظف ${tag}`, roleId: role.id },
      });
      staffIds.push(staff.id);
      return { staffId: staff.id, user: await journey.signIn(phone, 'admin') };
    };
    const settings = await member(['settings']);
    const orders = await member(['orders']);

    const unsigned = await http().get('/v1/admin/adha-season').expect(401);
    expect((unsigned.body as ErrorBody).code).toBe('UNAUTHORIZED');
    const asCustomer = await get(customer).expect(403);
    expect((asCustomer.body as ErrorBody).code).toBe('FORBIDDEN');
    for (const res of [
      await get(orders.user),
      await put(body(), orders.user),
      await http()
        .get('/v1/admin/adha-season/cutting-styles')
        .set('Authorization', as(orders.user)),
    ]) {
      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({
        code: 'PERMISSION_DENIED',
        details: { permission: 'settings' },
      });
    }
    await get(settings.user).expect(200);
    await http()
      .get('/v1/admin/adha-season/cutting-styles')
      .set('Authorization', as(settings.user))
      .expect(200);

    // The staff route takes the user's id; deactivating works whatever `staffRoles` is.
    await http()
      .patch(`/v1/admin/staff/${settings.user.userId}`)
      .set('Authorization', as(admin))
      .send({ isActive: false })
      .expect(200);
    await get(settings.user).expect(401);
  });

  it('lists every active cutting style, oldest first, for the season form', async () => {
    const res = await http()
      .get('/v1/admin/adha-season/cutting-styles')
      .set('Authorization', as(admin))
      .expect(200);
    const items = (res.body as { items: { id: string; name: Name }[] }).items;
    const ours = items.filter((item) =>
      [...cuts.map(({ id }) => id), inactiveCutId].includes(item.id),
    );
    expect(ours).toEqual(cuts);
    for (const item of items)
      expect(Object.keys(item).sort()).toEqual(['id', 'name']);
    expect(Object.keys(res.body as object)).toEqual(['items']);
  });

  it('refuses adha in cod.allowedOrderTypes (adhaNeverCod)', async () => {
    const before = await prisma.operationsSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
    const res = await http()
      .patch('/v1/admin/settings/operations')
      .set('Authorization', as(admin))
      .send({
        cod: {
          enabled: before.codEnabled,
          maxOrderHalalas: before.codMaxOrderHalalas,
          allowedOrderTypes: ['ready_meat', 'adha'],
          confirmation: before.codConfirmation,
        },
      })
      .expect(400);
    expect(res.body).toMatchObject({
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
    expect(after.codAllowedOrderTypes).toEqual(before.codAllowedOrderTypes);
  });

  it('serialises two first saves: both answer 200, one season row, one audit entry each', async () => {
    const [a, b] = await Promise.all([
      put(body({ hijriYear: 1448 })),
      put(body({ hijriYear: 1449 })),
    ]);
    expect([a.status, b.status]).toEqual([200, 200]);
    const rows = await prisma.adhaSeason.findMany();
    expect(rows).toHaveLength(1);
    const season = (await get().expect(200)).body as SeasonBody;
    expect([1448, 1449]).toContain(season.hijriYear);
    expect(await auditCount('adha.season.updated', season.id)).toBe(2);
    expect(await prisma.adhaDay.count({ where: { seasonId: season.id } })).toBe(
      1,
    );
  });

  it('serialises a save beside an activation: both succeed and the season stays whole', async () => {
    await saved();
    const [saveRes, activateRes] = await Promise.all([
      put(body({ cancelUntilHoursBefore: 24 })),
      action('activate'),
    ]);
    expect([saveRes.status, activateRes.status]).toEqual([200, 200]);
    const season = (await get().expect(200)).body as SeasonBody;
    expect(season).toMatchObject({
      isActive: true,
      cancelUntilHoursBefore: 24,
      days: [{ date: '2027-05-16' }],
    });
    expect(await auditCount('adha.season.updated', season.id)).toBe(2);
    expect(await auditCount('adha.season.activated', season.id)).toBe(1);
  });

  it('refuses removing a slot a live order refers to (ADHA_SLOT_HAS_BOOKINGS), removes it once the order is cancelled, and clears a cart’s choice of a removed slot', async () => {
    const season = await saved();
    const ordered = slotOf(season, '2027-05-16', '07:00')?.id ?? '';
    const carted = slotOf(season, '2027-05-16', '13:00')?.id ?? '';
    const order = await prisma.order.create({
      data: {
        number: `JZ-E2E-${tag}-A1`,
        userId: customer.userId,
        vendorId,
        status: 'confirmed',
        orderType: 'adha',
        fulfilmentMethod: 'pickup',
        fulfilmentDate: new Date('2027-05-16T00:00:00Z'),
        adhaSlotId: ordered,
        paymentMethod: 'mada',
        subtotalHalalas: 165000n,
        vatHalalas: 21522n,
        totalHalalas: 165000n,
        deliveryFeeHalalas: 0,
        commissionBasisPoints: 1250,
        customerName: 'Abdullah Alharbi',
        customerPhone: '+966500008999',
        vendorSnapshot: {
          name: { ar: 'متجر', en: 'Store' },
          phone: null,
          location: null,
          city: null,
        },
        pickupSnapshot: {
          name: { ar: 'متجر', en: 'Store' },
          address: null,
          location: null,
          phone: null,
          hours: null,
        },
      },
    });
    const cart = await prisma.cart.upsert({
      where: { userId: customer.userId },
      create: { userId: customer.userId, adhaSlotId: carted },
      update: { adhaSlotId: carted },
    });
    try {
      const refused = await put(
        body({
          days: [
            day('2027-05-16', {
              slots: [{ start: '13:00', end: '17:00', capacity: 20 }],
            }),
          ],
        }),
      ).expect(409);
      expect(refused.body).toMatchObject({
        code: 'ADHA_SLOT_HAS_BOOKINGS',
        details: { date: '2027-05-16', start: '07:00', booked: 0 },
      });
      expect((await get().expect(200)).body).toEqual(season);

      // QA ADH-F2: a cancelled order holds no booking, so its slot goes (§2.2, §7).
      await prisma.order.update({
        where: { id: order.id },
        data: { status: 'cancelled' },
      });
      const removed = (
        await put(
          body({
            days: [
              day('2027-05-16', {
                slots: [{ start: '13:00', end: '17:00', capacity: 20 }],
              }),
            ],
          }),
        ).expect(200)
      ).body as SeasonBody;
      expect(slotOf(removed, '2027-05-16', '07:00')).toBeUndefined();
      expect(
        (await prisma.order.findUniqueOrThrow({ where: { id: order.id } }))
          .adhaSlotId,
      ).toBeNull();
      expect(
        (await prisma.cart.findUniqueOrThrow({ where: { id: cart.id } }))
          .adhaSlotId,
      ).toBe(carted);

      await put(
        body({
          days: [
            day('2027-05-16', {
              slots: [{ start: '07:00', end: '11:00', capacity: 30 }],
            }),
          ],
        }),
      ).expect(200);
      expect(
        (await prisma.cart.findUniqueOrThrow({ where: { id: cart.id } }))
          .adhaSlotId,
      ).toBeNull();
    } finally {
      await prisma.order.delete({ where: { id: order.id } });
      await prisma.cart.delete({ where: { id: cart.id } });
    }
  });

  it('backfills an Adha order’s cancel hours from the season with the migration’s own statement, keeping its deadline (QA ADH-F4)', async () => {
    const season = await saved(body({ cancelUntilHoursBefore: 30 }));
    const statement = /UPDATE "orders"[\s\S]*?;/.exec(
      readFileSync(
        join(
          __dirname,
          '..',
          'prisma',
          'migrations',
          '20261224000100_order_adha_cancel_hours',
          'migration.sql',
        ),
        'utf8',
      ),
    )?.[0];
    expect(statement).toBeDefined();
    const order = await prisma.order.create({
      data: {
        number: `JZ-E2E-${tag}-F4`,
        userId: customer.userId,
        vendorId,
        status: 'confirmed',
        orderType: 'adha',
        fulfilmentMethod: 'pickup',
        fulfilmentDate: new Date('2027-05-16T00:00:00Z'),
        adhaSlotId: slotOf(season, '2027-05-16', '07:00')?.id ?? '',
        paymentMethod: 'mada',
        subtotalHalalas: 165000n,
        vatHalalas: 21522n,
        totalHalalas: 165000n,
        deliveryFeeHalalas: 0,
        commissionBasisPoints: 1250,
        customerName: 'Abdullah Alharbi',
        customerPhone: '+966500008999',
        vendorSnapshot: {
          name: { ar: 'متجر', en: 'Store' },
          phone: null,
          location: null,
          city: null,
        },
        pickupSnapshot: {
          name: { ar: 'متجر', en: 'Store' },
          address: null,
          location: null,
          phone: null,
          hours: null,
        },
      },
    });
    try {
      // Placed before the column: null, so its deadline is the season's 30 hours.
      expect(order.adhaCancelHoursBefore).toBeNull();
      await prisma.$executeRawUnsafe(statement ?? '');
      const filled = await prisma.order.findUniqueOrThrow({
        where: { id: order.id },
      });
      expect(filled.adhaCancelHoursBefore).toBe(30);

      // Run again after a season change, it leaves a filled order alone.
      await saved(body({ cancelUntilHoursBefore: 48 }));
      await prisma.$executeRawUnsafe(statement ?? '');
      expect(
        (await prisma.order.findUniqueOrThrow({ where: { id: order.id } }))
          .adhaCancelHoursBefore,
      ).toBe(30);
    } finally {
      await prisma.order.delete({ where: { id: order.id } });
    }
  });

  it('removes adha from the saved COD order types with the migration’s own statement', async () => {
    const migration = readFileSync(
      join(
        __dirname,
        '..',
        'prisma',
        'migrations',
        '20261223000500_adha_season',
        'migration.sql',
      ),
      'utf8',
    );
    const statement = /UPDATE "operations_settings"[\s\S]*?;/.exec(
      migration,
    )?.[0];
    expect(statement).toBeDefined();
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "cod_allowed_order_types" = ARRAY['ready_meat', 'adha', 'cooked']
      WHERE "singleton"`;
    await prisma.$executeRawUnsafe(statement ?? '');
    const after = await prisma.operationsSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
    expect(after.codAllowedOrderTypes).toEqual(['ready_meat', 'cooked']);
  });
});
