import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { OccasionDayBookings } from '../domain/ports/occasion-day-bookings.port';
import { OccasionMapper } from './occasion.mapper';

/** `OccasionDayBookings` on `occasion_day_bookings`. */
@Injectable()
export class PrismaOccasionDayBookings implements OccasionDayBookings {
  constructor(private readonly db: DbContext) {}

  async bookedBetween(
    from: string,
    to: string,
  ): Promise<ReadonlyMap<string, number>> {
    try {
      const rows = await this.db.client.occasionDayBooking.findMany({
        where: {
          date: {
            gte: OccasionMapper.fromCalendarDate(from),
            lte: OccasionMapper.fromCalendarDate(to),
          },
          carcasses: { gt: 0 },
        },
      });
      return new Map(
        rows.map((row) => [
          OccasionMapper.toCalendarDate(row.date),
          row.carcasses,
        ]),
      );
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
