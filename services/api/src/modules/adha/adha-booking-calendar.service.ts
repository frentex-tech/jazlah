import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { AdhaBooking } from '@modules/catalog';
import type { AdhaCalendar, AdhaCalendarSeason } from '@modules/scheduling';
import { FeatureFlagsService } from '@modules/settings';
import { adhaPhaseOf } from './adha-phase-of';
import type { AdhaSeasonRow } from './adha-season-row.type';
import { toAdhaCalendarSeason } from './to-adha-calendar-season';

/**
 * The season as checkout and the catalog read it (#131), bound to the catalog's
 * ADHA_BOOKING and scheduling's ADHA_CALENDAR (neither may import this module):
 *
 * - `isOpen`: Adha products can be bought now: the `adha` flag on, the season active, its
 *   phase `early` or `direct` (contract §1, §2.3).
 * - `season`: the active season's days and slots, null while the flag is off or no
 *   season is active; checkout applies `lastBookingDate` and the cut-offs.
 * - `lockSlotCapacity`: a slot's capacity `FOR SHARE`, for scheduling's reservation (the
 *   slots are this module's table).
 *
 * Read from the database on each call, never cached here (the public catalog's own
 * 30 s cache is cleared by every season write; a phase boundary crossed by time alone
 * shows within that TTL).
 */
@Injectable()
export class AdhaBookingCalendarService implements AdhaBooking, AdhaCalendar {
  constructor(
    private readonly db: DbContext,
    private readonly flags: FeatureFlagsService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async isOpen(): Promise<boolean> {
    const row = await this.activeRow();
    return row !== null && adhaPhaseOf(row, this.clock.now()) !== 'closed';
  }

  async season(): Promise<AdhaCalendarSeason | null> {
    const row = await this.activeRow();
    return row === null ? null : toAdhaCalendarSeason(row);
  }

  async lockSlotCapacity(slotId: string): Promise<number | null> {
    try {
      const rows = await this.db.client.$queryRaw<{ capacity: number }[]>`
        SELECT "capacity" FROM "adha_slots" WHERE "id" = ${slotId}::uuid FOR SHARE`;
      return rows[0]?.capacity ?? null;
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** The active season with its days and slots; null while the flag is off or none is active. */
  private async activeRow(): Promise<AdhaSeasonRow | null> {
    if (!(await this.flags.isEnabled('adha'))) return null;
    try {
      return await this.db.client.adhaSeason.findFirst({
        where: { singleton: true, isActive: true },
        include: { days: { include: { slots: true } } },
      });
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
