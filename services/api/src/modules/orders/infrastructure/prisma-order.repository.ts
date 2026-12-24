import { OutboxWriter } from '@infra/database/outbox-writer';
import { Injectable } from '@nestjs/common';
import type { Money } from '@common/money/money';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { escapeLikePattern } from '@common/text/escape-like-pattern';
import { toLatinDigits } from '@common/text/to-latin-digits';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { FINAL_ORDER_STATUSES } from '../domain/final-order-statuses.constants';
import type { Order } from '../domain/order.type';
import type { OrderDraft } from '../domain/order-draft.type';
import type { OrderExportRow } from '../domain/order-export-row.type';
import type { OrderListFilter } from '../domain/order-list-filter.type';
import type { OrderSummary } from '../domain/order-summary.type';
import { ORDER_SUMMARY_ITEM_NAMES } from '../domain/order-summary-item-names.constants';
import type { OrderStatusChange } from '../domain/order-status-change.type';
import type { TimeWindow } from '../domain/time-window.type';
import type { ActiveOrderLookup } from '../domain/ports/active-order-lookup.port';
import type { OrderAddressUsage } from '../domain/ports/order-address-usage.port';
import { PAST_ORDER_STATUSES } from '../domain/past-order-statuses.constants';
import { pointsBaseOf } from '../domain/points-base-of';
import type { OrderRepository } from '../domain/ports/order.repository.port';
import { OrderMapper } from './order.mapper';
import { WITH_DETAILS } from './order-details-include.constants';

/** A list row's glimpse of the lines, read in the list query itself (no read per order). */
const WITH_SUMMARY = {
  items: {
    orderBy: { position: 'asc' },
    take: ORDER_SUMMARY_ITEM_NAMES,
    select: { imageUrl: true, snapshot: true },
  },
  _count: { select: { items: true } },
  // Read only, for the cooking badge (KIT-API-2): whether the cooking module made a job.
  cookingJob: { select: { id: true } },
} satisfies Prisma.OrderInclude;

/** `OrderRepository` on tables `orders`, `order_items`, `order_status_history` and `order_number_counters` (and, read only, whether `cooking_jobs` holds the order's job). */
@Injectable()
export class PrismaOrderRepository
  implements OrderRepository, OrderAddressUsage, ActiveOrderLookup
{
  constructor(
    private readonly db: DbContext,
    private readonly outbox: OutboxWriter,
  ) {}

  async reschedule(
    id: string,
    date: string,
    window: TimeWindow | null,
    adhaSlotId: string | null,
  ): Promise<Order> {
    const row = await this.query(() =>
      this.db.client.order.update({
        where: { id },
        data: {
          fulfilmentDate: new Date(`${date}T00:00:00Z`),
          windowStart: window?.start ?? null,
          windowEnd: window?.end ?? null,
          adhaSlotId,
        },
        include: WITH_DETAILS,
      }),
    );
    return OrderMapper.toOrder(row);
  }

  async nextSequence(day: CalendarDate): Promise<number> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<{ lastValue: number }[]>`
        INSERT INTO "order_number_counters" ("day", "last_value")
        VALUES (${day}::date, 1)
        ON CONFLICT ("day") DO UPDATE
          SET "last_value" = "order_number_counters"."last_value" + 1
        RETURNING "last_value" AS "lastValue"`,
    );
    const row = rows[0];
    if (row === undefined) {
      throw new AppError(ErrorCode.INTERNAL_ERROR, {
        cause: new Error('The order number counter answered nothing'),
      });
    }
    return row.lastValue;
  }

  async create(draft: OrderDraft): Promise<Order> {
    const row = await this.query(() =>
      this.db.client.order.create({
        data: OrderMapper.toCreateData(draft),
        include: WITH_DETAILS,
      }),
    );
    return OrderMapper.toOrder(row);
  }

  async findOfCustomer(userId: string, id: string): Promise<Order | null> {
    const row = await this.query(() =>
      this.db.client.order.findFirst({
        where: { id, userId },
        include: WITH_DETAILS,
      }),
    );
    return row === null ? null : OrderMapper.toOrder(row);
  }

  async findOfVendor(vendorId: string, id: string): Promise<Order | null> {
    const row = await this.query(() =>
      this.db.client.order.findFirst({
        where: { id, vendorId },
        include: WITH_DETAILS,
      }),
    );
    return row === null ? null : OrderMapper.toOrder(row);
  }

  async findById(id: string): Promise<Order | null> {
    const row = await this.query(() =>
      this.db.client.order.findUnique({
        where: { id },
        include: WITH_DETAILS,
      }),
    );
    return row === null ? null : OrderMapper.toOrder(row);
  }

  async lockForWrite(id: string, vendorId?: string): Promise<Order | null> {
    const scopeVendorId = vendorId ?? null;
    const rows = await this.query(
      () => this.db.client.$queryRaw<{ id: string }[]>`
        SELECT "id"
        FROM "orders"
        WHERE "id" = ${id}::uuid
          AND (${scopeVendorId}::uuid IS NULL OR "vendor_id" = ${scopeVendorId}::uuid)
        FOR UPDATE`,
    );
    if (rows.length === 0) {
      return null;
    }
    return this.findById(id);
  }

  async setInternalNote(id: string, note: string | null): Promise<Order> {
    await this.query(() =>
      this.db.client.order.update({
        where: { id },
        data: { internalNote: note },
      }),
    );
    return this.foundUnderLock(id);
  }

  async setCodPart(id: string, amount: Money): Promise<Order> {
    await this.query(() =>
      this.db.client.order.update({
        where: { id },
        data: { codHalalas: BigInt(amount.halalas) },
      }),
    );
    return this.foundUnderLock(id);
  }

  async setRefundPending(id: string, amount: Money): Promise<void> {
    await this.query(() =>
      this.db.client.order.update({
        where: { id },
        data: { refundPendingHalalas: amount.halalas },
      }),
    );
  }

  async setWalletParts(
    id: string,
    wallet: Money,
    walletRestored: Money,
    walletGivenBack: Money,
  ): Promise<Order> {
    await this.query(() =>
      this.db.client.order.update({
        where: { id },
        data: {
          walletHalalas: wallet.halalas,
          walletRestoredHalalas: walletRestored.halalas,
          walletGivenBackHalalas: walletGivenBack.halalas,
        },
      }),
    );
    return this.foundUnderLock(id);
  }

  /** The order just updated under its lock, in this transaction. */
  private async foundUnderLock(id: string): Promise<Order> {
    const order = await this.findById(id);
    if (order === null) {
      // Updated in this transaction, under its lock: unreachable.
      throw new AppError(ErrorCode.INTERNAL_ERROR, {
        cause: new Error('The order vanished under its lock'),
      });
    }
    return order;
  }

  async overdueHoldingWallet(now: Date, limit: number): Promise<string[]> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<{ id: string }[]>`
        SELECT "id"
        FROM "orders"
        WHERE "status" = 'pending_payment'
          AND "expires_at" < ${now}
          AND "wallet_halalas" > "wallet_restored_halalas"
        ORDER BY "expires_at", "id"
        LIMIT ${limit}`,
    );
    return rows.map((row) => row.id);
  }

  async lockExpiredForDay(
    vendorId: string,
    day: CalendarDate,
    now: Date,
  ): Promise<string[]> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<{ id: string }[]>`
      SELECT id FROM orders
      WHERE vendor_id = ${vendorId}::uuid AND fulfilment_date = ${day}::date
        AND status = 'pending_payment' AND expires_at < ${now}
      ORDER BY id FOR UPDATE SKIP LOCKED
    `,
    );
    return rows.map(({ id }) => id);
  }

  async expiredCapacity(
    vendorId: string,
    from: CalendarDate,
    to: CalendarDate,
    now: Date,
  ) {
    return this.query(
      () => this.db.client.$queryRaw<
        { date: CalendarDate; orders: number; carcasses: number }[]
      >`
      SELECT to_char(fulfilment_date, 'YYYY-MM-DD') AS date,
        count(*)::int AS orders, sum(carcasses)::int AS carcasses
      FROM orders
      WHERE vendor_id = ${vendorId}::uuid
        AND fulfilment_date BETWEEN ${from}::date AND ${to}::date
        AND status = 'pending_payment' AND expires_at < ${now}
        AND adha_slot_id IS NULL
      GROUP BY fulfilment_date
    `,
    );
  }

  async expiredAdhaCarcasses(
    vendorId: string,
    slotIds: readonly string[],
    now: Date,
  ): Promise<Map<string, number>> {
    if (slotIds.length === 0) return new Map();
    const rows = await this.query(
      () => this.db.client.$queryRaw<{ slotId: string; carcasses: number }[]>`
      SELECT adha_slot_id AS "slotId", sum(carcasses)::int AS carcasses
      FROM orders
      WHERE vendor_id = ${vendorId}::uuid
        AND adha_slot_id = ANY(${[...slotIds]}::uuid[])
        AND status = 'pending_payment' AND expires_at < ${now}
      GROUP BY adha_slot_id
    `,
    );
    return new Map(rows.map((row) => [row.slotId, row.carcasses]));
  }

  async transition(change: OrderStatusChange): Promise<Order> {
    const updated = await this.query(() =>
      this.db.client.order.updateMany({
        where: { id: change.orderId, status: change.from },
        data: {
          status: change.to,
          slaughteredAt: change.slaughteredAt,
          updatedAt: change.at,
          ...(change.to === 'cancelled' ? { cancelReason: change.note } : {}),
        },
      }),
    );
    if (updated.count !== 1) {
      throw new AppError(ErrorCode.ORDER_TRANSITION_NOT_ALLOWED, {
        details: { from: change.from, to: change.to },
      });
    }
    const history = await this.query(() =>
      this.db.client.orderStatusHistory.create({
        data: {
          orderId: change.orderId,
          fromStatus: change.from,
          toStatus: change.to,
          actorType: change.actorType,
          actorId: change.actorId,
          note: change.note,
          createdAt: change.at,
        },
      }),
    );
    const order = await this.findById(change.orderId);
    if (
      order !== null &&
      change.to !== 'new' &&
      change.to !== 'pending_payment'
    ) {
      await this.outbox.write(
        `order-history:${history.id}`,
        'notifications.transactional',
        {
          userId: order.userId,
          orderId: order.id,
          kind:
            change.from === 'pending_payment' &&
            change.to === 'cancelled' &&
            change.actorType === 'system'
              ? 'payment_expired'
              : change.to,
        },
      );
    }
    if (
      order !== null &&
      (change.to === 'delivered' ||
        change.to === 'collected' ||
        change.to === 'cancelled' ||
        change.to === 'returned')
    ) {
      // Loyalty earns on the first two and takes back on the others (LOY-API-1).
      await this.outbox.write(
        `order-points:${history.id}`,
        'loyalty.order-points',
        {
          userId: order.userId,
          orderId: order.id,
          status: change.to,
          baseHalalas: String(pointsBaseOf(order).halalas),
        },
      );
    }
    if (
      order !== null &&
      (change.to === 'delivered' || change.to === 'collected')
    ) {
      // The ratings module asks for a rating 2 hours after it (RAT-API-1).
      await this.outbox.write(
        `rating-request:${history.id}`,
        'ratings.rating-request',
        { userId: order.userId, orderId: order.id },
      );
      // Finance records the store's sale and Jazlah's commission (FIN-API-1).
      await this.outbox.write(
        `finance-sale:${history.id}`,
        'finance.order-sales',
        { orderId: order.id },
      );
    }
    if (order === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return order;
  }

  async isLocked(userId: string, addressId: string): Promise<boolean> {
    const order = await this.query(() =>
      this.db.client.order.findFirst({
        where: {
          userId,
          savedAddressId: addressId,
          status: { notIn: [...FINAL_ORDER_STATUSES] },
        },
        select: { id: true },
      }),
    );
    return order !== null;
  }

  async hasActiveOrders(userId: string): Promise<boolean> {
    const order = await this.query(() =>
      this.db.client.order.findFirst({
        where: {
          userId,
          status: { notIn: [...FINAL_ORDER_STATUSES] },
        },
        select: { id: true },
      }),
    );
    return order !== null;
  }

  async list(
    filter: OrderListFilter,
    page: PageRequest,
  ): Promise<Page<OrderSummary>> {
    const rows = await this.query(() =>
      this.db.client.order.findMany({
        where: { ...toCondition(filter), ...keysetAfter(page.cursor) },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
        include: WITH_SUMMARY,
      }),
    );
    return toPage(
      rows.map((row) => OrderMapper.toSummary(row)),
      page.limit,
    );
  }

  /**
   * shortcut: unpaged; a day's board or a 31-day export is a few thousand rows at an Eid
   * peak. Page or stream it if that grows past what one response should carry.
   */
  async listOldestFirst(filter: OrderListFilter): Promise<OrderSummary[]> {
    const rows = await this.query(() =>
      this.db.client.order.findMany({
        where: toCondition(filter),
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        include: WITH_SUMMARY,
      }),
    );
    return rows.map((row) => OrderMapper.toSummary(row));
  }

  async listForExport(filter: OrderListFilter): Promise<OrderExportRow[]> {
    const rows = await this.query(() =>
      this.db.client.order.findMany({
        where: toCondition(filter),
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        include: {
          ...WITH_SUMMARY,
          history: { select: { fromStatus: true, toStatus: true } },
        },
      }),
    );
    return rows.map((row) => OrderMapper.toExportRow(row));
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

/**
 * The `where` of a list's filters. The scope and the search sit under `AND`, so the `OR`
 * of the search never meets the `OR` of the keyset condition spread beside it. The search
 * is matched, case-insensitively, in the order number, the customer's name and (digits
 * read as Latin) the customer's mobile. No index serves it: it narrows a list the owner,
 * vendor or status filter already bounds.
 */
function toCondition(filter: OrderListFilter): Prisma.OrderWhereInput {
  const { scope, search, placed } = filter;
  const all: Prisma.OrderWhereInput[] = [];
  if (placed !== undefined) {
    all.push({ createdAt: { gte: placed.from, lt: placed.to } });
  }
  if (scope !== undefined) {
    const past = [...PAST_ORDER_STATUSES];
    all.push({ status: scope === 'past' ? { in: past } : { notIn: past } });
  }
  if (search !== undefined) {
    all.push({
      OR: [
        {
          number: {
            contains: escapeLikePattern(search),
            mode: 'insensitive',
          },
        },
        {
          customerName: {
            contains: escapeLikePattern(search),
            mode: 'insensitive',
          },
        },
        {
          customerPhone: {
            contains: escapeLikePattern(toLatinDigits(search)),
          },
        },
      ],
    });
  }
  return {
    ...(filter.userId === undefined ? {} : { userId: filter.userId }),
    ...(filter.vendorId === undefined ? {} : { vendorId: filter.vendorId }),
    ...(filter.status === undefined ? {} : { status: filter.status }),
    ...(filter.refundPending === true
      ? { refundPendingHalalas: { gt: 0 } }
      : {}),
    ...(filter.paymentMethod === undefined
      ? {}
      : { paymentMethod: filter.paymentMethod }),
    ...(filter.fulfilmentDate === undefined
      ? {}
      : { fulfilmentDate: new Date(`${filter.fulfilmentDate}T00:00:00Z`) }),
    ...(all.length === 0 ? {} : { AND: all }),
  };
}
