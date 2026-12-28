import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { VisitSeats } from '../domain/ports/visit-seats.port';
import type { VisitActiveBookings } from '../domain/visit-active-bookings.type';
import { ACTIVE_VISIT_BOOKING_STATUSES } from '../domain/visit-booking-statuses.constants';
import type { VisitSlotLoad } from '../domain/visit-slot-load.type';
import { VisitScheduleMapper } from './visit-schedule.mapper';

/** `VisitSeats` on `visit_slot_loads` (the seat counters) and `visit_bookings`. */
@Injectable()
export class PrismaVisitSeats implements VisitSeats {
  constructor(private readonly db: DbContext) {}

  async loads(
    vendorId: string,
    from: string,
    to: string,
  ): Promise<VisitSlotLoad[]> {
    const rows = await this.query(() =>
      this.db.client.visitSlotLoad.findMany({
        where: { vendorId, date: this.between(from, to) },
      }),
    );
    return rows.map((row) => ({
      date: VisitScheduleMapper.toCalendarDate(row.date),
      startMinute: row.startMinute,
      visitorsBooked: row.visitorsBooked,
    }));
  }

  async activeBookings(
    vendorId: string,
    from: string,
    to: string,
  ): Promise<VisitActiveBookings[]> {
    const groups = await this.query(() =>
      this.db.client.visitBooking.groupBy({
        by: ['date', 'startMinute', 'status'],
        where: {
          vendorId,
          date: this.between(from, to),
          status: { in: [...ACTIVE_VISIT_BOOKING_STATUSES] },
        },
        _count: { _all: true },
      }),
    );
    const counts = new Map<string, VisitActiveBookings>();
    for (const group of groups) {
      const date = VisitScheduleMapper.toCalendarDate(group.date);
      const key = `${date}|${group.startMinute}`;
      const sum = counts.get(key) ?? {
        date,
        startMinute: group.startMinute,
        active: 0,
        reachedBooked: 0,
      };
      // Of the active statuses only `pending_payment` has not reached `booked`.
      counts.set(key, {
        ...sum,
        active: sum.active + group._count._all,
        reachedBooked:
          sum.reachedBooked +
          (group.status === 'pending_payment' ? 0 : group._count._all),
      });
    }
    return [...counts.values()];
  }

  private between(from: string, to: string) {
    return {
      gte: VisitScheduleMapper.toDateColumn(from),
      lte: VisitScheduleMapper.toDateColumn(to),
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
