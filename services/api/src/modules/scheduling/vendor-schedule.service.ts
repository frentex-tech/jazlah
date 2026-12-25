import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { OperationsSettingsService } from '@modules/settings';
import { CapacityService } from './capacity.service';
import { isClosedByVendor } from './is-closed-by-vendor';
import { ordersLimitOf } from './orders-limit-of';
import { SCHEDULING_AUDIT } from './scheduling-audit-actions.constants';
import type { VendorSchedule } from './vendor-schedule.type';
import type { VendorWeek } from './vendor-week.type';

/**
 * The schedule a vendor sets for itself, from its own dashboard: the weekdays it does not
 * work and the orders it takes a day (`vendor_capacities`), and one day closed or opened
 * against its week (the day's row in `day_capacities`). `SchedulingService` and
 * `CapacityService.reserve` read it, so a change counts from the next order, on the
 * website and in the app. Orders already booked stay. Eid al-Adha is scheduled by its
 * season, not by this. Audited in the same transaction.
 *
 * Rules (each answers VALIDATION_FAILED before anything is written):
 * - `ordersPerDay` above the admin's daily limit: `max` on `ordersPerDay`. A limit the
 *   admin lowers later wins by itself (`ordersLimitOf`);
 * - a day before today or past the booking horizon: `withinHorizon` on `date`.
 */
@Injectable()
export class VendorScheduleService {
  constructor(
    private readonly db: DbContext,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    private readonly audit: AuditLogWriter,
    private readonly capacity: CapacityService,
    private readonly settings: OperationsSettingsService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async scheduleOf(vendorId: string): Promise<VendorSchedule> {
    const { today, horizon, closedDays, defaultCapacity } =
      await this.horizon();
    const [own, week, bookings] = await Promise.all([
      this.capacity.dailyLimitsOf(vendorId),
      this.capacity.vendorWeekOf(vendorId),
      this.capacity.bookingsOf(
        vendorId,
        today,
        RiyadhCalendar.addDays(today, horizon - 1),
      ),
    ]);
    const maxOrdersPerDay = own.ordersPerDay ?? defaultCapacity.ordersPerDay;
    const days = Array.from({ length: horizon }, (_, index) => {
      const date = RiyadhCalendar.addDays(today, index);
      const booking = bookings.get(date);
      const isClosed = isClosedByVendor(week, date, booking);
      return {
        date,
        isOpen: !isClosed,
        isException: isClosed !== isClosedByVendor(week, date, undefined),
        platformClosed:
          closedDays.find((day) => day.date === date)?.scope ?? null,
        ordersBooked: booking?.ordersBooked ?? 0,
        ordersLimit: ordersLimitOf(week, maxOrdersPerDay, booking),
      };
    });
    return { ...week, maxOrdersPerDay, days };
  }

  /** Sets the week and the daily orders; the days set one by one stay as they are. */
  async setWeek(
    vendorId: string,
    week: VendorWeek,
    actorId: string,
  ): Promise<VendorSchedule> {
    const [admin, { defaultCapacity }] = await Promise.all([
      this.capacity.dailyLimitsOf(vendorId),
      this.settings.current(),
    ]);
    if (
      week.ordersPerDay !== null &&
      week.ordersPerDay > (admin.ordersPerDay ?? defaultCapacity.ordersPerDay)
    ) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [{ field: 'ordersPerDay', constraints: ['max'] }],
      });
    }
    const closedWeekdays = [...week.closedWeekdays].sort();
    await this.transactions.run(async () => {
      const own = { closedWeekdays, vendorOrdersPerDay: week.ordersPerDay };
      await this.query(() =>
        this.db.client.vendorCapacity.upsert({
          where: { vendorId },
          create: { vendorId, ...own },
          update: own,
        }),
      );
      await this.audit.write({
        actorId,
        ...SCHEDULING_AUDIT.vendorWeekSet,
        entityId: vendorId,
        metadata: {
          closedWeekdays: closedWeekdays.join(','),
          ordersPerDay: week.ordersPerDay,
        },
      });
    });
    return this.scheduleOf(vendorId);
  }

  /** Opens or closes one day; set back to what the week says, it follows the week again. */
  async setDay(
    vendorId: string,
    date: CalendarDate,
    isOpen: boolean,
    actorId: string,
  ): Promise<VendorSchedule> {
    const { today, horizon } = await this.horizon();
    if (date < today || date >= RiyadhCalendar.addDays(today, horizon)) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [{ field: 'date', constraints: ['withinHorizon'] }],
      });
    }
    await this.transactions.run(async () => {
      const week = await this.capacity.vendorWeekOf(vendorId);
      const own =
        isOpen === !isClosedByVendor(week, date, undefined) ? null : !isOpen;
      await this.query(
        () => this.db.client.$executeRaw`
          INSERT INTO "day_capacities" ("vendor_id", "date", "is_closed_by_vendor", "updated_at")
          VALUES (${vendorId}::uuid, ${date}::date, ${own}::boolean, now())
          ON CONFLICT ("vendor_id", "date") DO UPDATE
          SET "is_closed_by_vendor" = EXCLUDED."is_closed_by_vendor",
              "updated_at" = now()`,
      );
      await this.audit.write({
        actorId,
        ...SCHEDULING_AUDIT.vendorDaySet,
        entityId: vendorId,
        metadata: { date, isOpen },
      });
    });
    return this.scheduleOf(vendorId);
  }

  private async horizon() {
    const settings = await this.settings.current();
    return {
      ...settings,
      today: RiyadhCalendar.dateOf(this.clock.now()),
      horizon: Math.max(settings.bookingHorizonDays, 1),
    };
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
