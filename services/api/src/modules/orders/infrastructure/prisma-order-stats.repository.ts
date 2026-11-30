import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { Prisma } from '@infra/database/generated/prisma/client';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { FINAL_ORDER_STATUSES } from '../domain/final-order-statuses.constants';
import type { OrderDayStatusCount } from '../domain/order-day-status-count.type';
import type { OrderDeliveryDayCount } from '../domain/order-delivery-day-count.type';
import { ORDER_OVERVIEW_STATUSES } from '../domain/order-overview-statuses.constants';
import type { OrderOverviewScope } from '../domain/order-overview-scope.type';
import type { OrderStatus } from '../domain/order-status.type';
import { ORDER_STATUSES } from '../domain/order-statuses.constants';
import type { OrderStatsRepository } from '../domain/ports/order-stats.repository.port';
import type { VendorSales } from '../domain/vendor-sales.type';

const HANDED_OVER: OrderStatus[] = ['delivered', 'collected'];
const NOT_SALES: OrderStatus[] = [
  ...ORDER_OVERVIEW_STATUSES.uncounted,
  ...ORDER_OVERVIEW_STATUSES.noRevenue,
];
const OPEN: OrderStatus[] = ORDER_STATUSES.filter(
  (status) =>
    !FINAL_ORDER_STATUSES.includes(status) &&
    !(ORDER_OVERVIEW_STATUSES.uncounted as readonly OrderStatus[]).includes(
      status,
    ),
);

/**
 * `OrderStatsRepository` on tables `orders` and `order_status_history`, one aggregate
 * query each. The day of an instant is whole 24-hour steps from `from`, a Riyadh
 * midnight. Served by `orders_created_at_id_idx` (or the vendor's), the history's
 * `(to_status, created_at)` index and the orders' `(status, fulfilment_date)` index.
 */
@Injectable()
export class PrismaOrderStatsRepository implements OrderStatsRepository {
  constructor(private readonly db: DbContext) {}

  async countByDayAndStatus(
    scope: OrderOverviewScope,
    from: Date,
  ): Promise<OrderDayStatusCount[]> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<
        (Omit<OrderDayStatusCount, 'totalHalalas'> & { totalHalalas: bigint })[]
      >`
        SELECT ${dayIndexOf(Prisma.sql`"created_at"`, from)} AS "dayIndex",
               "status"::text AS "status", count(*)::int AS "orders",
               sum("total_halalas")::bigint AS "totalHalalas"
        FROM "orders"
        WHERE "created_at" >= ${from} ${vendorCondition(scope, Prisma.sql`"vendor_id"`)}
        GROUP BY 1, 2`,
    );
    return rows.map((row) => ({
      ...row,
      totalHalalas: Number(row.totalHalalas),
    }));
  }

  countDeliveriesByDay(
    scope: OrderOverviewScope,
    from: Date,
  ): Promise<OrderDeliveryDayCount[]> {
    return this.query(
      () => this.db.client.$queryRaw<OrderDeliveryDayCount[]>`
        SELECT ${dayIndexOf(Prisma.sql`h."created_at"`, from)} AS "dayIndex",
               to_char(o."fulfilment_date", 'YYYY-MM-DD') AS "fulfilmentDate",
               count(*)::int AS "orders"
        FROM "order_status_history" h
        JOIN "orders" o ON o."id" = h."order_id"
        WHERE h."to_status" = ANY(${HANDED_OVER}::"order_status"[])
          AND h."created_at" >= ${from} ${vendorCondition(scope, Prisma.sql`o."vendor_id"`)}
        GROUP BY 1, 2`,
    );
  }

  async topVendors(
    scope: OrderOverviewScope,
    from: Date,
    limit: number,
  ): Promise<VendorSales[]> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<
        (Omit<VendorSales, 'salesHalalas'> & { salesHalalas: bigint })[]
      >`
        SELECT "vendor_id"::text AS "vendorId", count(*)::int AS "orders",
               sum("total_halalas")::bigint AS "salesHalalas"
        FROM "orders"
        WHERE "created_at" >= ${from}
          AND NOT ("status" = ANY(${NOT_SALES}::"order_status"[]))
          ${vendorCondition(scope, Prisma.sql`"vendor_id"`)}
        GROUP BY "vendor_id"
        ORDER BY 3 DESC, 1
        LIMIT ${limit}`,
    );
    return rows.map((row) => ({
      ...row,
      salesHalalas: Number(row.salesHalalas),
    }));
  }

  async countLate(scope: OrderOverviewScope, today: string): Promise<number> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<{ late: number }[]>`
        SELECT count(*)::int AS "late"
        FROM "orders"
        WHERE "status" = ANY(${OPEN}::"order_status"[])
          AND "fulfilment_date" < ${today}::date
          ${vendorCondition(scope, Prisma.sql`"vendor_id"`)}`,
    );
    return rows[0]?.late ?? 0;
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

/** Whole days from `from` to the instant `column`, from 0. */
function dayIndexOf(column: Prisma.Sql, from: Date): Prisma.Sql {
  return Prisma.sql`floor(extract(epoch FROM (${column} - ${from}::timestamptz)) / 86400)::int`;
}

/** `AND <column> = <vendor>` for one store's scope; nothing for every order. */
function vendorCondition(
  scope: OrderOverviewScope,
  column: Prisma.Sql,
): Prisma.Sql {
  return scope.vendorId === undefined
    ? Prisma.empty
    : Prisma.sql`AND ${column} = ${scope.vendorId}::uuid`;
}
