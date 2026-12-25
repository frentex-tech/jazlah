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
import { VendorDirectory } from '@modules/vendors';
import { CapacityService } from './capacity.service';
import type { DayLimits } from './day-limits.type';
import { isClosedByVendor } from './is-closed-by-vendor';
import { SCHEDULING_AUDIT } from './scheduling-audit-actions.constants';
import type { VendorCapacity } from './vendor-capacity.type';
import type { VendorDailyLimits } from './vendor-daily-limits.type';

/**
 * A vendor's capacity as the admin sets it (SCH-API-2, admin capacity tab): its own
 * daily limits (table `vendor_capacities`) and one day's own limits (the day's row in
 * `day_capacities`, beside its bookings). `CapacityService.reserve` and the days read
 * both, so a change counts from the next order. Every write locks the row it changes
 * (an upsert, or `SELECT … FOR UPDATE`) and is audited in the same transaction.
 *
 * Rules (each answers before anything is written):
 * - an unknown vendor is NOT_FOUND (`VendorDirectory`);
 * - a day before today in Riyadh cannot be set (VALIDATION_FAILED `notPast` on `date`);
 * - clearing a day without its own limits is NOT_FOUND.
 *
 * Bookings are the day rows' counts, as every capacity read: orders are released from
 * them when cancelled (cash on delivery has no unpaid expiry yet).
 */
@Injectable()
export class VendorCapacityService {
  constructor(
    private readonly db: DbContext,
    // Narrowed to what is used, so a unit test passes a plain object.
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    private readonly audit: AuditLogWriter,
    private readonly capacity: CapacityService,
    private readonly settings: OperationsSettingsService,
    @Inject(VendorDirectory)
    private readonly vendors: Pick<VendorDirectory, 'storeOf'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** The vendor's daily limits and each day of the booking horizon from today. */
  async capacityOf(vendorId: string): Promise<VendorCapacity> {
    await this.assertVendor(vendorId);
    const settings = await this.settings.current();
    const today = RiyadhCalendar.dateOf(this.clock.now());
    const horizon = Math.max(settings.bookingHorizonDays, 1);
    const [own, week, bookings] = await Promise.all([
      this.capacity.dailyLimitsOf(vendorId),
      this.capacity.vendorWeekOf(vendorId),
      this.capacity.bookingsOf(
        vendorId,
        today,
        RiyadhCalendar.addDays(today, horizon - 1),
      ),
    ]);
    const days = Array.from({ length: horizon }, (_, index) => {
      const date = RiyadhCalendar.addDays(today, index);
      const booking = bookings.get(date);
      return {
        date,
        ordersBooked: booking?.ordersBooked ?? 0,
        carcassesBooked: booking?.carcassesBooked ?? 0,
        ordersLimit: booking?.ordersLimit ?? null,
        carcassesLimit: booking?.carcassesLimit ?? null,
        isVendorClosed: isClosedByVendor(week, date, booking),
      };
    });
    return { vendorId, ...own, vendorOrdersPerDay: week.ordersPerDay, days };
  }

  /** Sets the vendor's own daily limits (null: back to the platform default). */
  async setDailyLimits(
    vendorId: string,
    limits: VendorDailyLimits,
    actorId: string,
  ): Promise<VendorCapacity> {
    await this.assertVendor(vendorId);
    await this.transactions.run(async () => {
      await this.query(
        () => this.db.client.$executeRaw`
          INSERT INTO "vendor_capacities" ("vendor_id", "orders_per_day", "carcasses_per_day", "updated_at")
          VALUES (${vendorId}::uuid, ${limits.ordersPerDay}::int, ${limits.carcassesPerDay}::int, now())
          ON CONFLICT ("vendor_id") DO UPDATE
          SET "orders_per_day" = EXCLUDED."orders_per_day",
              "carcasses_per_day" = EXCLUDED."carcasses_per_day",
              "updated_at" = now()`,
      );
      await this.audit.write({
        actorId,
        ...SCHEDULING_AUDIT.dailyLimitsSet,
        entityId: vendorId,
        metadata: { ...limits },
      });
    });
    return this.capacityOf(vendorId);
  }

  /** Sets one day's own limits (null: the daily limit); a limit below what is booked closes the day and keeps the bookings. */
  async setDayLimits(
    vendorId: string,
    date: CalendarDate,
    limits: DayLimits,
    actorId: string,
  ): Promise<VendorCapacity> {
    if (date < RiyadhCalendar.dateOf(this.clock.now())) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [{ field: 'date', constraints: ['notPast'] }],
      });
    }
    await this.assertVendor(vendorId);
    await this.transactions.run(async () => {
      await this.query(
        () => this.db.client.$executeRaw`
          INSERT INTO "day_capacities" ("vendor_id", "date", "orders_limit", "carcasses_limit", "updated_at")
          VALUES (${vendorId}::uuid, ${date}::date, ${limits.ordersLimit}::int, ${limits.carcassesLimit}::int, now())
          ON CONFLICT ("vendor_id", "date") DO UPDATE
          SET "orders_limit" = EXCLUDED."orders_limit",
              "carcasses_limit" = EXCLUDED."carcasses_limit",
              "updated_at" = now()`,
      );
      await this.audit.write({
        actorId,
        ...SCHEDULING_AUDIT.dayLimitsSet,
        entityId: vendorId,
        metadata: { date, ...limits },
      });
    });
    return this.capacityOf(vendorId);
  }

  /** Removes one day's own limits (back to the daily limit); NOT_FOUND when it has none. */
  async clearDayLimits(
    vendorId: string,
    date: CalendarDate,
    actorId: string,
  ): Promise<VendorCapacity> {
    await this.assertVendor(vendorId);
    await this.transactions.run(async () => {
      // The row stays: it holds the day's bookings.
      const [row] = await this.query(
        () => this.db.client.$queryRaw<DayLimits[]>`
          SELECT "orders_limit" AS "ordersLimit", "carcasses_limit" AS "carcassesLimit"
          FROM "day_capacities"
          WHERE "vendor_id" = ${vendorId}::uuid AND "date" = ${date}::date
          FOR UPDATE`,
      );
      if (
        row === undefined ||
        (row.ordersLimit === null && row.carcassesLimit === null)
      ) {
        throw new AppError(ErrorCode.NOT_FOUND);
      }
      await this.query(
        () => this.db.client.$executeRaw`
          UPDATE "day_capacities"
          SET "orders_limit" = NULL, "carcasses_limit" = NULL, "updated_at" = now()
          WHERE "vendor_id" = ${vendorId}::uuid AND "date" = ${date}::date`,
      );
      await this.audit.write({
        actorId,
        ...SCHEDULING_AUDIT.dayLimitsCleared,
        entityId: vendorId,
        metadata: { date },
      });
    });
    return this.capacityOf(vendorId);
  }

  private async assertVendor(vendorId: string): Promise<void> {
    if ((await this.vendors.storeOf(vendorId)) === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
