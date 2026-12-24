import { forwardRef, Inject, Injectable, Optional } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { ReadExpiredAdhaCarcassesUseCase } from '@modules/orders';
import { ADHA_CALENDAR, type AdhaCalendar } from './adha-calendar.port';
import type { AdhaSlotBooked } from './adha-slot-booked.type';
import type { AdhaSlotRequest } from './adha-slot-request.type';
import type { AdhaVendorSlotBooked } from './adha-vendor-slot-booked.type';

/**
 * The vendors' bookings in Eid al-Adha slots (table `adha_slot_bookings`, ADH-API-1 #131),
 * in carcasses, apart from the ordinary days (`day_capacities`).
 *
 * - For the season's save (inside its transaction): what is booked in each slot
 *   (`bookedOf`), and forgetting the empty rows of a slot about to be deleted
 *   (`removeEmpty`; a slot with any row cannot be: RESTRICT).
 * - For checkout: one vendor's booked carcasses by slot (`vendorBookedOf`, unpaid orders
 *   past their expiry released), and taking and giving back an order's carcasses
 *   (`reserve`, `release`, inside the order's transaction; `CapacityService` calls them
 *   for an order with a slot). `reserve` is `CapacityService.reserve`'s pattern: the
 *   row is made if missing (`INSERT … ON CONFLICT DO NOTHING`), then one conditional
 *   `UPDATE … WHERE carcasses_booked + n <= capacity`, so two orders for the last
 *   carcass cannot both succeed. The capacity is read `FOR SHARE` first (adha's
 *   `ADHA_CALENDAR.lockSlotCapacity`: the slots are its table), so a reservation
 *   waits for a season save changing it (which locks the slots `FOR UPDATE`) instead of
 *   booking against the old one.
 */
@Injectable()
export class AdhaSlotBookingsService {
  constructor(
    private readonly db: DbContext,
    @Inject(forwardRef(() => ReadExpiredAdhaCarcassesUseCase))
    private readonly expired: Pick<ReadExpiredAdhaCarcassesUseCase, 'execute'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Optional()
    @Inject(ADHA_CALENDAR)
    private readonly calendar: Pick<
      AdhaCalendar,
      'lockSlotCapacity'
    > | null = null,
  ) {}

  /** The carcasses the vendor holds in each of these slots, unpaid orders past their expiry left out; slots without any are left out. */
  async vendorBookedOf(
    vendorId: string,
    slotIds: readonly string[],
  ): Promise<Map<string, number>> {
    if (slotIds.length === 0) return new Map();
    return this.transactions.run(
      async () => {
        // Counters first, as CapacityService.bookingsOf: a release in between cannot make a slot look twice as free.
        const rows = await this.query(() =>
          this.db.client.adhaSlotBooking.findMany({
            where: {
              vendorId,
              slotId: { in: [...slotIds] },
              carcassesBooked: { gt: 0 },
            },
            select: { slotId: true, carcassesBooked: true },
          }),
        );
        const expired = await this.expired.execute(vendorId, slotIds);
        return new Map(
          rows.map((row) => [
            row.slotId,
            Math.max(0, row.carcassesBooked - (expired.get(row.slotId) ?? 0)),
          ]),
        );
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  /**
   * Each vendor's carcasses in these slots (only `vendorId`'s when given), counted as
   * `vendorBookedOf` counts them, so the adha board's booked is capacity − the remaining a
   * customer sees (an order cancelled after preparing keeps its carcasses, contract §4.4);
   * slot and vendor pairs without any are left out.
   */
  async bookedByVendorOf(
    slotIds: readonly string[],
    vendorId?: string,
  ): Promise<AdhaVendorSlotBooked[]> {
    if (slotIds.length === 0) return [];
    return this.transactions.run(
      async () => {
        const rows = await this.query(() =>
          this.db.client.adhaSlotBooking.findMany({
            where: {
              vendorId,
              slotId: { in: [...slotIds] },
              carcassesBooked: { gt: 0 },
            },
            select: { slotId: true, vendorId: true, carcassesBooked: true },
          }),
        );
        const vendorIds = [...new Set(rows.map((row) => row.vendorId))];
        const expired = new Map(
          await Promise.all(
            vendorIds.map(
              async (id) =>
                [id, await this.expired.execute(id, slotIds)] as const,
            ),
          ),
        );
        return rows
          .map((row) => ({
            slotId: row.slotId,
            vendorId: row.vendorId,
            carcasses: Math.max(
              0,
              row.carcassesBooked -
                (expired.get(row.vendorId)?.get(row.slotId) ?? 0),
            ),
          }))
          .filter((booked) => booked.carcasses > 0);
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  /**
   * Takes the order's carcasses in the slot for its vendor; DAY_FULL (`details.slotId`,
   * `details.remaining`) when they would pass its capacity, ADHA_SLOT_REQUIRED
   * (`notOnDate`) when the slot is gone.
   */
  async reserve(request: AdhaSlotRequest): Promise<void> {
    const { slotId, vendorId, carcasses } = request;
    // The slots are adha's table: their capacity comes locked through the port (no port, no slot).
    const capacity = (await this.calendar?.lockSlotCapacity(slotId)) ?? null;
    if (capacity === null) {
      throw new AppError(ErrorCode.ADHA_SLOT_REQUIRED, {
        details: { reason: 'notOnDate' },
      });
    }
    await this.query(
      () => this.db.client.$executeRaw`
        INSERT INTO "adha_slot_bookings" ("slot_id", "vendor_id", "updated_at")
        VALUES (${slotId}::uuid, ${vendorId}::uuid, now())
        ON CONFLICT ("slot_id", "vendor_id") DO NOTHING`,
    );
    const changed = await this.query(
      () => this.db.client.$executeRaw`
        UPDATE "adha_slot_bookings"
        SET "carcasses_booked" = "carcasses_booked" + ${carcasses},
            "updated_at" = now()
        WHERE "slot_id" = ${slotId}::uuid AND "vendor_id" = ${vendorId}::uuid
          AND "carcasses_booked" + ${carcasses} <= ${capacity}`,
    );
    if (changed === 0) {
      const booked = await this.query(() =>
        this.db.client.adhaSlotBooking.findUnique({
          where: { slotId_vendorId: { slotId, vendorId } },
          select: { carcassesBooked: true },
        }),
      );
      // As the days list counts: unpaid orders past their expiry are released.
      const expired = await this.expired.execute(vendorId, [slotId]);
      const live = Math.max(
        0,
        (booked?.carcassesBooked ?? 0) - (expired.get(slotId) ?? 0),
      );
      throw new AppError(ErrorCode.DAY_FULL, {
        details: { slotId, remaining: Math.max(0, capacity - live) },
      });
    }
  }

  /** Gives back what `reserve` took (an order cancelled or moved); never below zero. */
  async release(request: AdhaSlotRequest): Promise<void> {
    const { slotId, vendorId, carcasses } = request;
    await this.query(
      () => this.db.client.$executeRaw`
        UPDATE "adha_slot_bookings"
        SET "carcasses_booked" = GREATEST("carcasses_booked" - ${carcasses}, 0),
            "updated_at" = now()
        WHERE "slot_id" = ${slotId}::uuid AND "vendor_id" = ${vendorId}::uuid`,
    );
  }

  /** The live bookings (more than 0 carcasses) of these slots, by slot; slots without one are left out. */
  async bookedOf(
    slotIds: readonly string[],
  ): Promise<Map<string, AdhaSlotBooked>> {
    if (slotIds.length === 0) return new Map();
    const rows = await this.query(() =>
      this.db.client.adhaSlotBooking.groupBy({
        by: ['slotId'],
        where: { slotId: { in: [...slotIds] }, carcassesBooked: { gt: 0 } },
        _sum: { carcassesBooked: true },
        _max: { carcassesBooked: true },
      }),
    );
    return new Map(
      rows.map((row) => [
        row.slotId,
        {
          total: row._sum.carcassesBooked ?? 0,
          maxVendor: row._max.carcassesBooked ?? 0,
        },
      ]),
    );
  }

  /** Deletes the rows of these slots that hold no carcass (released bookings). */
  async removeEmpty(slotIds: readonly string[]): Promise<void> {
    if (slotIds.length === 0) return;
    await this.query(() =>
      this.db.client.adhaSlotBooking.deleteMany({
        where: { slotId: { in: [...slotIds] }, carcassesBooked: 0 },
      }),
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
