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

  async hold(
    date: string,
    carcasses: number,
    perDay: number,
  ): Promise<boolean> {
    const day = OccasionMapper.fromCalendarDate(date);
    try {
      const held = await this.db.client.$queryRaw<{ date: Date }[]>`
        INSERT INTO "occasion_day_bookings" ("date", "carcasses")
        SELECT ${day}::date, ${carcasses}::int WHERE ${carcasses}::int <= ${perDay}::int
        ON CONFLICT ("date") DO UPDATE
          SET "carcasses" = "occasion_day_bookings"."carcasses" + EXCLUDED."carcasses"
          WHERE "occasion_day_bookings"."carcasses" + EXCLUDED."carcasses" <= ${perDay}::int
        RETURNING "date"`;
      return held.length > 0;
    } catch (error) {
      mapPrismaError(error);
    }
  }

  async release(date: string, carcasses: number): Promise<void> {
    try {
      await this.db.client.$executeRaw`
        UPDATE "occasion_day_bookings"
        SET "carcasses" = GREATEST("carcasses" - ${carcasses}::int, 0)
        WHERE "date" = ${OccasionMapper.fromCalendarDate(date)}::date`;
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
