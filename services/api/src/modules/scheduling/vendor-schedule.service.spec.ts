import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { DbContext } from '@infra/database/db-context';
import type { OperationsSettingsService } from '@modules/settings';
import type { CapacityService } from './capacity.service';
import type { DayBooking } from './day-booking.type';
import { VendorScheduleService } from './vendor-schedule.service';
import type { VendorWeek } from './vendor-week.type';

const VENDOR = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';
const OWNER = '1b2c3d4e-0000-4000-8000-000000000001';
// 00:30 on Monday 2026-11-30 in Riyadh, still 2026-11-29 in UTC.
const NOW = new Date('2026-11-29T21:30:00Z');

/** What is shown and refused. What is saved is proved in `test/capacity.e2e-spec.ts`. */
describe('VendorScheduleService', () => {
  let audit: InMemoryAuditLog;
  let writes: number;

  function service(over: {
    week?: Partial<VendorWeek>;
    adminLimit?: number | null;
    bookings?: Map<string, Partial<DayBooking>>;
  }): VendorScheduleService {
    const write = () => {
      writes += 1;
      return Promise.resolve(1);
    };
    return new VendorScheduleService(
      {
        client: {
          $executeRaw: write,
          vendorCapacity: { upsert: write },
        },
      } as unknown as DbContext,
      { run: (work) => work() },
      audit as unknown as AuditLogWriter,
      {
        dailyLimitsOf: () =>
          Promise.resolve({ ordersPerDay: over.adminLimit ?? null }),
        vendorWeekOf: () =>
          Promise.resolve({
            closedWeekdays: [],
            ordersPerDay: null,
            ...over.week,
          }),
        bookingsOf: () => Promise.resolve(over.bookings ?? new Map()),
      } as unknown as CapacityService,
      {
        current: () =>
          Promise.resolve({
            bookingHorizonDays: 7,
            closedDays: [{ date: '2026-12-02', scope: 'both' }],
            defaultCapacity: { ordersPerDay: 40, carcassesPerDay: 10 },
          }),
      } as unknown as OperationsSettingsService,
      new FixedClock(NOW),
    );
  }

  const failureOf = (promise: Promise<unknown>) =>
    promise.then(
      () => 'resolved',
      (error: unknown) => (error instanceof AppError ? error : 'other'),
    );

  beforeEach(() => {
    audit = new InMemoryAuditLog();
    writes = 0;
  });

  it('shows each day of the horizon as the store and the platform set it', async () => {
    const schedule = await service({
      week: { closedWeekdays: [5], ordersPerDay: 9 },
      bookings: new Map([
        ['2026-12-01', { ordersBooked: 2, isClosedByVendor: true }],
        ['2026-12-04', { ordersBooked: 0, isClosedByVendor: false }],
      ]),
    }).scheduleOf(VENDOR);

    expect(schedule).toMatchObject({
      closedWeekdays: [5],
      ordersPerDay: 9,
      maxOrdersPerDay: 40,
    });
    expect(
      schedule.days.map((day) => [day.date, day.isOpen, day.isException]),
    ).toEqual([
      ['2026-11-30', true, false],
      ['2026-12-01', false, true],
      ['2026-12-02', true, false],
      ['2026-12-03', true, false],
      ['2026-12-04', true, true],
      ['2026-12-05', true, false],
      ['2026-12-06', true, false],
    ]);
    expect(schedule.days[1]).toMatchObject({ ordersBooked: 2, ordersLimit: 9 });
    expect(schedule.days[2]?.platformClosed).toBe('both');
  });

  it.each([
    ['the platform’s default', null, 41],
    ['the admin’s limit', 5, 6],
  ])('refuses more orders a day than %s', async (_name, adminLimit, orders) => {
    const error = await failureOf(
      service({ adminLimit }).setWeek(
        VENDOR,
        { closedWeekdays: [], ordersPerDay: orders },
        OWNER,
      ),
    );

    expect(error).toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      details: [{ field: 'ordersPerDay', constraints: ['max'] }],
    });
    expect(writes).toBe(0);
    expect(audit.rows).toEqual([]);
  });

  it('takes exactly the admin’s limit, audited', async () => {
    await service({ adminLimit: 5 }).setWeek(
      VENDOR,
      { closedWeekdays: [6, 5], ordersPerDay: 5 },
      OWNER,
    );

    expect(writes).toBe(1);
    expect(audit.rows).toHaveLength(1);
  });

  it.each(['2026-11-29', '2026-12-07'])(
    'refuses %s, outside the horizon in Riyadh',
    async (date) => {
      const error = await failureOf(
        service({}).setDay(VENDOR, date, false, OWNER),
      );

      expect(error).toMatchObject({
        code: ErrorCode.VALIDATION_FAILED,
        details: [{ field: 'date', constraints: ['withinHorizon'] }],
      });
      expect(writes).toBe(0);
    },
  );

  it.each(['2026-11-30', '2026-12-06'])(
    'takes %s, the first and last day of the horizon',
    async (date) => {
      await service({}).setDay(VENDOR, date, false, OWNER);

      expect(writes).toBe(1);
    },
  );
});
