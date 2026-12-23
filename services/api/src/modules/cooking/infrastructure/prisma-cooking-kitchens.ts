import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { Prisma } from '@infra/database/generated/prisma/client';
import type { CookingKitchen } from '../domain/cooking-kitchen.type';
import type { CookingKitchens } from '../domain/ports/cooking-kitchens.port';
import { CookingJobMapper } from './cooking-job.mapper';

/** A kitchen with what assignment weighs on one day. */
const withLoadOn = (date: string) =>
  ({
    zones: { select: { zoneId: true } },
    dishes: { select: { dishId: true } },
    dayLoads: {
      where: { date: CookingJobMapper.fromCalendarDate(date) },
      select: { booked: true },
    },
  }) satisfies Prisma.KitchenInclude;

/**
 * `CookingKitchens`: the kitchens' rows (`kitchens`, `kitchen_zones`, `kitchen_dishes`)
 * read only, and `kitchen_day_loads`, which only this module writes (DECISIONS.md,
 * KIT-API-2). Booking is contract §2.2's pattern: `INSERT … ON CONFLICT DO NOTHING`, then
 * one conditional `UPDATE … booked + q <= daily_capacity`; no row changed means full.
 */
@Injectable()
export class PrismaCookingKitchens implements CookingKitchens {
  constructor(private readonly db: DbContext) {}

  async listOn(date: string): Promise<CookingKitchen[]> {
    const rows = await this.query(() =>
      this.db.client.kitchen.findMany({
        orderBy: { id: 'asc' },
        include: withLoadOn(date),
      }),
    );
    return rows.map(toKitchen);
  }

  async findOn(id: string, date: string): Promise<CookingKitchen | null> {
    const row = await this.query(() =>
      this.db.client.kitchen.findUnique({
        where: { id },
        include: withLoadOn(date),
      }),
    );
    return row === null ? null : toKitchen(row);
  }

  async book(
    kitchenId: string,
    date: string,
    quantity: number,
  ): Promise<boolean> {
    await this.ensureRow(kitchenId, date);
    const changed = await this.query(
      () => this.db.client.$executeRaw`
        UPDATE "kitchen_day_loads" AS l
        SET "booked" = l."booked" + ${quantity}
        FROM "kitchens" AS k
        WHERE k."id" = l."kitchen_id"
          AND l."kitchen_id" = ${kitchenId}::uuid AND l."date" = ${date}::date
          AND l."booked" + ${quantity} <= k."daily_capacity"`,
    );
    return changed > 0;
  }

  async bookOverCapacity(
    kitchenId: string,
    date: string,
    quantity: number,
  ): Promise<void> {
    await this.ensureRow(kitchenId, date);
    await this.query(
      () => this.db.client.$executeRaw`
        UPDATE "kitchen_day_loads" SET "booked" = "booked" + ${quantity}
        WHERE "kitchen_id" = ${kitchenId}::uuid AND "date" = ${date}::date`,
    );
  }

  async free(kitchenId: string, date: string, quantity: number): Promise<void> {
    await this.query(
      () => this.db.client.$executeRaw`
        UPDATE "kitchen_day_loads" SET "booked" = "booked" - ${quantity}
        WHERE "kitchen_id" = ${kitchenId}::uuid AND "date" = ${date}::date`,
    );
  }

  private async ensureRow(kitchenId: string, date: string): Promise<void> {
    await this.query(
      () => this.db.client.$executeRaw`
        INSERT INTO "kitchen_day_loads" ("kitchen_id", "date", "booked")
        VALUES (${kitchenId}::uuid, ${date}::date, 0)
        ON CONFLICT ("kitchen_id", "date") DO NOTHING`,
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

function toKitchen(
  row: Prisma.KitchenGetPayload<{ include: ReturnType<typeof withLoadOn> }>,
): CookingKitchen {
  return {
    id: row.id,
    name: { ar: row.nameAr, en: row.nameEn },
    status: row.status,
    zoneIds: row.zones.map((zone) => zone.zoneId),
    dishIds: row.dishes.map((dish) => dish.dishId),
    dailyCapacity: row.dailyCapacity,
    booked: row.dayLoads[0]?.booked ?? 0,
    latitude: row.latitude,
    longitude: row.longitude,
    phone: row.phone,
    address: row.address,
  };
}
