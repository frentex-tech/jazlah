import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { AdhaSlotBooked } from './adha-slot-booked.type';

/**
 * The vendors' bookings in Eid al-Adha slots (table `adha_slot_bookings`, ADH-API-1 #131),
 * as the season's save needs them: what is booked in each slot, and forgetting the
 * empty rows of a slot about to be deleted (a slot with any row cannot be: RESTRICT).
 * Reserving and releasing come with checkout. Call both inside the season's transaction.
 */
@Injectable()
export class AdhaSlotBookingsService {
  constructor(private readonly db: DbContext) {}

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
