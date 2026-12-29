import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DbContext } from '@infra/database/db-context';
import { Prisma } from '@infra/database/generated/prisma/client';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { escapeLikePattern } from '@common/text/escape-like-pattern';
import type { OrderReference } from '../domain/order-reference.type';
import type { CustomerOrderTotals } from '../domain/customer-order-totals.type';
import type { HandedOverDayVat } from '../domain/handed-over-day-vat.type';
import { FINAL_ORDER_STATUSES } from '../domain/final-order-statuses.constants';
import type { OrderDayStatusCount } from '../domain/order-day-status-count.type';
import type { OrderDeliveryDayCount } from '../domain/order-delivery-day-count.type';
import { ORDER_OVERVIEW_STATUSES } from '../domain/order-overview-statuses.constants';
import type { OrderOverviewScope } from '../domain/order-overview-scope.type';
import type { CountedOrderSales } from '../domain/counted-order-sales.type';
import type { OrderStatus } from '../domain/order-status.type';
import { ORDER_STATUSES } from '../domain/order-statuses.constants';
import type { OrderStatsRepository } from '../domain/ports/order-stats.repository.port';
import type { ProductSales } from '../domain/product-sales.type';
import type { VendorSales } from '../domain/vendor-sales.type';

const LOCALIZED_NAME = z.object({ ar: z.string(), en: z.string() });

const HANDED_OVER: OrderStatus[] = ['delivered', 'collected'];
const NOT_SALES: OrderStatus[] = [
  ...ORDER_OVERVIEW_STATUSES.uncounted,
  ...ORDER_OVERVIEW_STATUSES.noRevenue,
];
const UNCOUNTED: OrderStatus[] = [...ORDER_OVERVIEW_STATUSES.uncounted];
const NO_REVENUE: OrderStatus[] = [...ORDER_OVERVIEW_STATUSES.noRevenue];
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

  /**
   * With the counted orders' ids: their refunds are the refunds module's
   * (`ORDER_REFUND_TOTALS`). shortcut: every id of the range in memory (a year of orders
   * is tens of thousands of uuids); aggregate in the database if the KPIs get slow.
   */
  async sumSales(
    from: Date,
    to: Date,
    scope: OrderOverviewScope = {},
  ): Promise<CountedOrderSales> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<
        {
          orders: number;
          totalHalalas: bigint;
          codOrders: number;
          codTotalHalalas: bigint;
          orderIds: string[];
        }[]
      >`
        WITH counted AS (
          SELECT "id", "total_halalas", "payment_method"
          FROM "orders"
          WHERE "created_at" >= ${from} AND "created_at" < ${to}
            AND NOT ("status" = ANY(${NOT_SALES}::"order_status"[]))
            ${vendorCondition(scope, Prisma.sql`"vendor_id"`)}
        )
        SELECT count(*)::int AS "orders",
               coalesce(sum("total_halalas"), 0)::bigint AS "totalHalalas",
               (count(*) FILTER (WHERE "payment_method" = 'cod'))::int AS "codOrders",
               coalesce(sum("total_halalas") FILTER (WHERE "payment_method" = 'cod'), 0)::bigint
                 AS "codTotalHalalas",
               coalesce(array_agg("id"::text), '{}') AS "orderIds"
        FROM counted`,
    );
    const row = rows[0];
    return {
      orders: row?.orders ?? 0,
      totalHalalas: Number(row?.totalHalalas ?? 0n),
      codOrders: row?.codOrders ?? 0,
      codTotalHalalas: Number(row?.codTotalHalalas ?? 0n),
      orderIds: row?.orderIds ?? [],
    };
  }

  async vatByDay(from: Date, to: Date): Promise<HandedOverDayVat[]> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<
        { dayIndex: number; orders: number; total: bigint; vat: bigint }[]
      >`
        SELECT ${dayIndexOf(Prisma.sql`h."created_at"`, from)} AS "dayIndex",
               count(*)::int AS "orders",
               -- The whole sale (D4): a deposit and a visit-fee credit are prepaid parts of it.
               coalesce(sum(o."total_halalas" + o."deposit_halalas" + o."visit_fee_credit_halalas"), 0)::bigint AS "total",
               coalesce(sum(o."vat_halalas"), 0)::bigint AS "vat"
        FROM "order_status_history" h
        JOIN "orders" o ON o."id" = h."order_id"
        WHERE h."to_status" = ANY(${HANDED_OVER}::"order_status"[])
          AND h."created_at" >= ${from} AND h."created_at" < ${to}
        GROUP BY 1`,
    );
    return rows.map((row) => ({
      dayIndex: row.dayIndex,
      orders: row.orders,
      totalHalalas: Number(row.total),
      vatHalalas: Number(row.vat),
    }));
  }

  /** One array parameter, as refunds' sumSucceededByOrder: a month of refunds may be many. */
  async handedOverAmong(orderIds: readonly string[]): Promise<string[]> {
    if (orderIds.length === 0) return [];
    const rows = await this.query(
      () => this.db.client.$queryRaw<{ orderId: string }[]>`
        SELECT DISTINCT h."order_id"::text AS "orderId"
        FROM "order_status_history" h
        WHERE h."order_id" = ANY(${[...orderIds]}::uuid[])
          AND h."to_status" = ANY(${HANDED_OVER}::"order_status"[])`,
    );
    return rows.map((row) => row.orderId);
  }

  /**
   * With the ids of each customer's sales, as sumSales: their refunds are the refunds
   * module's. Served by the orders' user index; a page of customers is at most 50 ids.
   */
  async totalsByCustomer(
    userIds: readonly string[],
  ): Promise<CustomerOrderTotals[]> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<
        {
          userId: string;
          orders: number;
          totalHalalas: bigint;
          saleOrderIds: string[];
          lastOrderAt: Date;
        }[]
      >`
        WITH placed AS (
          SELECT "id", "user_id", "total_halalas", "created_at",
                 NOT ("status" = ANY(${NO_REVENUE}::"order_status"[])) AS "isSale"
          FROM "orders"
          WHERE "user_id" = ANY(${[...userIds]}::uuid[])
            AND NOT ("status" = ANY(${UNCOUNTED}::"order_status"[]))
        )
        SELECT o."user_id"::text AS "userId", count(*)::int AS "orders",
               coalesce(sum(o."total_halalas") FILTER (WHERE o."isSale"), 0)::bigint
                 AS "totalHalalas",
               coalesce(array_agg(o."id"::text) FILTER (WHERE o."isSale"), '{}')
                 AS "saleOrderIds",
               max(o."created_at") AS "lastOrderAt"
        FROM placed o
        GROUP BY o."user_id"`,
    );
    return rows.map((row) => ({
      ...row,
      totalHalalas: Number(row.totalHalalas),
    }));
  }

  async topProducts(
    from: Date,
    to: Date,
    limit: number,
  ): Promise<ProductSales[]> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<
        {
          productId: string;
          name: unknown;
          quantity: number;
          salesHalalas: bigint;
        }[]
      >`
        SELECT i."product_id"::text AS "productId",
               (array_agg(i."snapshot" -> 'name' ORDER BY o."created_at" DESC, i."id"))[1] AS "name",
               sum(i."quantity")::int AS "quantity",
               sum(i."total_halalas")::bigint AS "salesHalalas"
        FROM "order_items" i
        JOIN "orders" o ON o."id" = i."order_id"
        WHERE o."created_at" >= ${from} AND o."created_at" < ${to}
          AND NOT (o."status" = ANY(${NOT_SALES}::"order_status"[]))
        GROUP BY i."product_id"
        ORDER BY 4 DESC, 1
        LIMIT ${limit}`,
    );
    return rows.map((row) => ({
      productId: row.productId,
      name: LOCALIZED_NAME.parse(row.name),
      quantity: row.quantity,
      salesHalalas: Number(row.salesHalalas),
    }));
  }

  async referencesOf(orderIds: readonly string[]): Promise<OrderReference[]> {
    const rows = await this.query(() =>
      this.db.client.order.findMany({
        where: { id: { in: [...orderIds] } },
        select: { id: true, number: true, totalHalalas: true },
      }),
    );
    return rows.map((row) => ({
      id: row.id,
      number: row.number,
      totalHalalas: Number(row.totalHalalas),
    }));
  }

  async occasionOrdersNumbered(text: string, limit: number): Promise<string[]> {
    const rows = await this.query(() =>
      this.db.client.order.findMany({
        where: {
          occasionRequestId: { not: null },
          number: { endsWith: escapeLikePattern(text), mode: 'insensitive' },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: limit,
        select: { id: true },
      }),
    );
    return rows.map((row) => row.id);
  }

  async waitingOrders(vendorId: string) {
    const result = await this.query(() =>
      this.db.client.order.aggregate({
        where: { vendorId, status: { in: ['new', 'confirmed'] } },
        _count: true,
        _min: { fulfilmentDate: true },
      }),
    );
    return {
      count: result._count,
      firstDate: result._min.fulfilmentDate?.toISOString().slice(0, 10) ?? null,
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
