import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { ReadExpiredCapacityUseCase } from '@modules/orders';
import { OperationsSettingsService } from '@modules/settings';
import { AdhaSlotBookingsService } from './adha-slot-bookings.service';
import type { CapacityRequest } from './capacity-request.type';
import type { DayBooking } from './day-booking.type';
import type { VendorDailyLimits } from './vendor-daily-limits.type';
import type { VendorWeek } from './vendor-week.type';

/**
 * Each vendor's bookings per Riyadh day (table `day_capacities`, SCH-API-2, FR-SCH-04).
 *
 * `reserve` takes one order (and its whole carcasses) on a day, atomically: the day's
 * row is made if missing (`INSERT … ON CONFLICT DO NOTHING`), then one conditional
 * `UPDATE … WHERE booked + n <= limit`; no row changed means the day is full
 * (DAY_FULL). No read-then-write and no lock on a row that may not exist, so two
 * reservations for the last place cannot both succeed. A limit is the day's own, else
 * the vendor's daily limit (`vendor_capacities`), else the operations settings'
 * default, and never more than the vendor's own (`ordersLimitOf`). A day the vendor closed
 * takes no place either: the days already refuse it, so here it only decides a race
 * (DAY_FULL). Call `reserve` and `release` inside the transaction that places or cancels
 * the order (`TransactionRunner.run`).
 *
 * An Eid al-Adha order (a request with `adhaSlotId`, #131) never touches the day: its
 * carcasses are taken from and given back to its slot (`AdhaSlotBookingsService`), so
 * every caller that reserves or releases (placing, cancelling, expiry, reschedule)
 * branches here, in one place.
 */
@Injectable()
export class CapacityService {
  constructor(
    private readonly db: DbContext,
    private readonly settings: OperationsSettingsService,
    @Inject(forwardRef(() => ReadExpiredCapacityUseCase))
    private readonly expiredCapacity: ReadExpiredCapacityUseCase,
    private readonly transactions: TransactionRunner,
    private readonly slots: AdhaSlotBookingsService,
  ) {}

  /** The vendor's bookings from `from` to `to` (both included), by day; days without a row are left out. */
  async bookingsOf(
    vendorId: string,
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<Map<CalendarDate, DayBooking>> {
    return this.transactions.run(
      async () => {
        // One repeatable snapshot on standalone reads. When joining placement, read
        // counters first so a concurrent release cannot make a slot look twice as free.
        const bookings = await this.storedBookingsOf(vendorId, from, to);
        for (const expired of await this.expiredCapacity.execute(
          vendorId,
          from,
          to,
        )) {
          const booking = bookings.get(expired.date);
          if (booking === undefined) continue;
          bookings.set(expired.date, {
            ...booking,
            ordersBooked: Math.max(0, booking.ordersBooked - expired.orders),
            carcassesBooked: Math.max(
              0,
              booking.carcassesBooked - expired.carcasses,
            ),
          });
        }
        return bookings;
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  private async storedBookingsOf(
    vendorId: string,
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<Map<CalendarDate, DayBooking>> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<(DayBooking & { date: string })[]>`
        SELECT to_char("date", 'YYYY-MM-DD') AS "date",
               "orders_booked" AS "ordersBooked", "carcasses_booked" AS "carcassesBooked",
               "orders_limit" AS "ordersLimit", "carcasses_limit" AS "carcassesLimit",
               "is_closed_by_vendor" AS "isClosedByVendor"
        FROM "day_capacities"
        WHERE "vendor_id" = ${vendorId}::uuid
          AND "date" BETWEEN ${from}::date AND ${to}::date`,
    );
    return new Map(rows.map(({ date, ...booking }) => [date, booking]));
  }

  /** The vendor's own daily limits (table `vendor_capacities`); both null without a row. */
  async dailyLimitsOf(vendorId: string): Promise<VendorDailyLimits> {
    const row = await this.query(() =>
      this.db.client.vendorCapacity.findUnique({
        where: { vendorId },
        select: { ordersPerDay: true, carcassesPerDay: true },
      }),
    );
    return row ?? { ordersPerDay: null, carcassesPerDay: null };
  }

  /** How the vendor itself works (table `vendor_capacities`); every weekday open without a row. */
  async vendorWeekOf(vendorId: string): Promise<VendorWeek> {
    const row = await this.query(() =>
      this.db.client.vendorCapacity.findUnique({
        where: { vendorId },
        select: { closedWeekdays: true, vendorOrdersPerDay: true },
      }),
    );
    return {
      closedWeekdays: row?.closedWeekdays ?? [],
      ordersPerDay: row?.vendorOrdersPerDay ?? null,
    };
  }

  /** Takes one order and `carcasses` whole carcasses on the day (or in its Adha slot); DAY_FULL when either would pass its limit. */
  async reserve(request: CapacityRequest): Promise<void> {
    const { vendorId, date, carcasses, adhaSlotId } = request;
    if (adhaSlotId !== undefined && adhaSlotId !== null) {
      return this.slots.reserve({ slotId: adhaSlotId, vendorId, carcasses });
    }
    const { defaultCapacity } = await this.settings.current();
    await this.query(
      () => this.db.client.$executeRaw`
        INSERT INTO "day_capacities" ("vendor_id", "date", "updated_at")
        VALUES (${vendorId}::uuid, ${date}::date, now())
        ON CONFLICT ("vendor_id", "date") DO NOTHING`,
    );
    const changed = await this.query(
      () => this.db.client.$executeRaw`
        UPDATE "day_capacities"
        SET "orders_booked" = "orders_booked" + 1,
            "carcasses_booked" = "carcasses_booked" + ${carcasses},
            "updated_at" = now()
        WHERE "vendor_id" = ${vendorId}::uuid AND "date" = ${date}::date
          AND "orders_booked" + 1 <= LEAST(COALESCE("orders_limit",
            (SELECT "orders_per_day" FROM "vendor_capacities" WHERE "vendor_id" = ${vendorId}::uuid),
            ${defaultCapacity.ordersPerDay}),
            (SELECT "vendor_orders_per_day" FROM "vendor_capacities" WHERE "vendor_id" = ${vendorId}::uuid))
          AND NOT COALESCE("is_closed_by_vendor",
            (SELECT EXTRACT(DOW FROM ${date}::date)::int = ANY("closed_weekdays")
             FROM "vendor_capacities" WHERE "vendor_id" = ${vendorId}::uuid),
            false)
          AND "carcasses_booked" + ${carcasses} <= COALESCE("carcasses_limit",
            (SELECT "carcasses_per_day" FROM "vendor_capacities" WHERE "vendor_id" = ${vendorId}::uuid),
            ${defaultCapacity.carcassesPerDay})`,
    );
    if (changed === 0) {
      throw new AppError(ErrorCode.DAY_FULL);
    }
  }

  /** Gives back what `reserve` took (an order cancelled); never below zero. */
  async release(request: CapacityRequest): Promise<void> {
    const { vendorId, date, carcasses, adhaSlotId } = request;
    if (adhaSlotId !== undefined && adhaSlotId !== null) {
      return this.slots.release({ slotId: adhaSlotId, vendorId, carcasses });
    }
    await this.query(
      () => this.db.client.$executeRaw`
        UPDATE "day_capacities"
        SET "orders_booked" = GREATEST("orders_booked" - 1, 0),
            "carcasses_booked" = GREATEST("carcasses_booked" - ${carcasses}, 0),
            "updated_at" = now()
        WHERE "vendor_id" = ${vendorId}::uuid AND "date" = ${date}::date`,
    );
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
