import { Injectable } from '@nestjs/common';
import { Prisma } from '@infra/database/generated/prisma/client';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { BalanceFilter } from '../domain/balance-filter.type';
import type { InstantRange } from '../domain/instant-range.type';
import type { LedgerEntry } from '../domain/ledger-entry.type';
import type { LedgerTotals } from '../domain/ledger-totals.type';
import type { LockedAccount } from '../domain/locked-account.type';
import type { NewLedgerEntry } from '../domain/new-ledger-entry.type';
import type { SaleAmounts } from '../domain/sale-amounts.type';
import type { SalesRow } from '../domain/sales-row.type';
import type { VendorBalance } from '../domain/vendor-balance.type';
import type { VendorLedgerRepository } from '../domain/ports/vendor-ledger.repository.port';
import { toLedgerEntry } from './ledger-entry.mapper';

/** Sale and refund entries: what sales and commission totals count. */
const TRADE: { in: ('sale' | 'refund')[] } = { in: ['sale', 'refund'] };

/** Each entry's store, read with it. */
const WITH_VENDOR = { account: { select: { vendorId: true } } } as const;

/**
 * `VendorLedgerRepository` on tables `vendor_accounts` and `vendor_ledger_entries`. An
 * account is made by `INSERT … ON CONFLICT DO NOTHING` then locked, so two first entries
 * at once make one account and queue on its row. Entries are only inserted; the check
 * constraints (no zero net; sales plus commission for a sale or refund) back up the
 * domain.
 */
@Injectable()
export class PrismaVendorLedgerRepository implements VendorLedgerRepository {
  constructor(private readonly db: DbContext) {}

  async lockAccount(vendorId: string): Promise<LockedAccount> {
    const row = await this.query(async () => {
      await this.db.client.vendorAccount.createMany({
        data: { vendorId },
        skipDuplicates: true,
      });
      await this.db.client.$queryRaw`
        SELECT "id" FROM "vendor_accounts" WHERE "vendor_id" = ${vendorId}::uuid FOR UPDATE`;
      return this.db.client.vendorAccount.findUnique({
        where: { vendorId },
        select: { id: true, balanceHalalas: true },
      });
    });
    if (row === null) {
      // The insert above made it, and accounts are never deleted.
      throw new AppError(ErrorCode.INTERNAL_ERROR, {
        cause: new Error('The vendor account vanished under its lock'),
      });
    }
    return { id: row.id, balance: Money.of(Number(row.balanceHalalas)) };
  }

  async findByReference(
    referenceType: string,
    referenceId: string,
  ): Promise<LedgerEntry | null> {
    const row = await this.query(() =>
      this.db.client.vendorLedgerEntry.findUnique({
        where: { referenceType_referenceId: { referenceType, referenceId } },
        include: WITH_VENDOR,
      }),
    );
    return row === null ? null : toLedgerEntry(row);
  }

  async append(
    account: LockedAccount,
    entry: NewLedgerEntry,
    balanceAfter: Money,
  ): Promise<LedgerEntry> {
    return this.query(async () => {
      const row = await this.db.client.vendorLedgerEntry.create({
        data: {
          accountId: account.id,
          kind: entry.kind,
          referenceType: entry.referenceType,
          referenceId: entry.referenceId,
          orderId: entry.orderId,
          orderNumber: entry.orderNumber,
          reference: entry.reference,
          salesHalalas: BigInt(entry.sales.halalas),
          commissionHalalas: BigInt(entry.commission.halalas),
          netHalalas: BigInt(entry.net.halalas),
          balanceAfterHalalas: BigInt(balanceAfter.halalas),
          commissionBasisPoints: entry.commissionBasisPoints,
          createdById: entry.createdById,
        },
        include: WITH_VENDOR,
      });
      await this.db.client.vendorAccount.update({
        where: { id: account.id },
        data: { balanceHalalas: BigInt(balanceAfter.halalas) },
      });
      return toLedgerEntry(row);
    });
  }

  async orderAmounts(orderId: string): Promise<SaleAmounts> {
    const sums = await this.query(() =>
      this.db.client.vendorLedgerEntry.aggregate({
        where: { orderId, kind: TRADE },
        _sum: { salesHalalas: true, commissionHalalas: true },
      }),
    );
    return {
      sales: Money.of(Number(sums._sum.salesHalalas ?? 0n)),
      commission: Money.of(Number(sums._sum.commissionHalalas ?? 0n)),
    };
  }

  async balanceOf(vendorId: string): Promise<Money> {
    const row = await this.query(() =>
      this.db.client.vendorAccount.findUnique({
        where: { vendorId },
        select: { balanceHalalas: true },
      }),
    );
    return Money.of(Number(row?.balanceHalalas ?? 0n));
  }

  async list(
    vendorId: string,
    range: InstantRange,
    page: PageRequest,
  ): Promise<Page<LedgerEntry>> {
    const rows = await this.query(() =>
      this.db.client.vendorLedgerEntry.findMany({
        where: {
          AND: [keysetAfter(page.cursor), createdIn(range)],
          account: { vendorId },
        },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
        include: WITH_VENDOR,
      }),
    );
    const found = toPage(rows, page.limit);
    return {
      items: found.items.map(toLedgerEntry),
      nextCursor: found.nextCursor,
    };
  }

  async listAll(vendorId: string, range: InstantRange): Promise<LedgerEntry[]> {
    const rows = await this.query(() =>
      this.db.client.vendorLedgerEntry.findMany({
        where: { ...createdIn(range), account: { vendorId } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        include: WITH_VENDOR,
      }),
    );
    return rows.map(toLedgerEntry);
  }

  async totals(
    range: InstantRange,
    vendorId: string | null,
  ): Promise<LedgerTotals> {
    const where = {
      ...createdIn(range),
      kind: TRADE,
      ...(vendorId === null ? {} : { account: { vendorId } }),
    };
    const sums = await this.query(() =>
      this.db.client.vendorLedgerEntry.aggregate({
        where,
        _sum: { salesHalalas: true, commissionHalalas: true },
      }),
    );
    const orders = await this.query(() =>
      this.db.client.vendorLedgerEntry.count({
        // Visit fees and animal deposits are sales with no order.
        where: { ...where, kind: 'sale', orderId: { not: null } },
      }),
    );
    return {
      sales: Money.of(Number(sums._sum.salesHalalas ?? 0n)),
      commission: Money.zero().subtract(
        Money.of(Number(sums._sum.commissionHalalas ?? 0n)),
      ),
      orders,
    };
  }

  async balances(
    filter: BalanceFilter,
    page: PageRequest,
  ): Promise<Page<VendorBalance>> {
    const rows = await this.query(() =>
      this.db.client.vendorAccount.findMany({
        where: { ...keysetAfter(page.cursor), ...accountsKept(filter) },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
        select: {
          id: true,
          vendorId: true,
          balanceHalalas: true,
          createdAt: true,
        },
      }),
    );
    const found = toPage(rows, page.limit);
    const sums = await this.query(() =>
      this.db.client.vendorLedgerEntry.groupBy({
        by: ['accountId'],
        where: {
          accountId: { in: found.items.map((row) => row.id) },
          kind: TRADE,
        },
        _sum: { salesHalalas: true, commissionHalalas: true },
      }),
    );
    const byAccount = new Map(sums.map((sum) => [sum.accountId, sum._sum]));
    return {
      nextCursor: found.nextCursor,
      items: found.items.map((row) => {
        const sum = byAccount.get(row.id);
        return {
          vendorId: row.vendorId,
          sales: Money.of(Number(sum?.salesHalalas ?? 0n)),
          commission: Money.zero().subtract(
            Money.of(Number(sum?.commissionHalalas ?? 0n)),
          ),
          balance: Money.of(Number(row.balanceHalalas)),
          createdAt: row.createdAt,
        };
      }),
    };
  }

  async netSince(vendorId: string, since: Date): Promise<Money> {
    const sum = await this.query(() =>
      this.db.client.vendorLedgerEntry.aggregate({
        where: {
          account: { vendorId },
          kind: { not: 'payout' },
          createdAt: { gte: since },
        },
        _sum: { netHalalas: true },
      }),
    );
    return Money.of(Number(sum._sum.netHalalas ?? 0n));
  }

  async firstEntryAt(vendorId: string): Promise<Date | null> {
    const first = await this.query(() =>
      this.db.client.vendorLedgerEntry.aggregate({
        where: { account: { vendorId }, kind: { not: 'payout' } },
        _min: { createdAt: true },
      }),
    );
    return first._min.createdAt;
  }

  async positiveBalances(): Promise<ReadonlyMap<string, Money>> {
    const rows = await this.query(() =>
      this.db.client.vendorAccount.findMany({
        where: { balanceHalalas: { gt: 0 } },
        select: { vendorId: true, balanceHalalas: true },
      }),
    );
    return new Map(
      rows.map((row) => [row.vendorId, Money.of(Number(row.balanceHalalas))]),
    );
  }

  salesByDay(range: InstantRange): Promise<SalesRow[]> {
    const start = range.start ?? new Date(0);
    return this.salesBy(
      range,
      Prisma.sql`floor(extract(epoch FROM (e."created_at" - ${start}::timestamptz)) / 86400)::int::text`,
    );
  }

  salesByVendor(range: InstantRange): Promise<SalesRow[]> {
    return this.salesBy(range, Prisma.sql`a."vendor_id"::text`);
  }

  /** Sale and refund entries in the range summed per `key`, in the database. */
  private async salesBy(
    range: InstantRange,
    key: Prisma.Sql,
  ): Promise<SalesRow[]> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<
        { key: string; orders: number; sales: bigint; commission: bigint }[]
      >`
        SELECT ${key} AS "key",
               (count(*) FILTER (WHERE e."kind" = 'sale' AND e."order_id" IS NOT NULL))::int AS "orders",
               coalesce(sum(e."sales_halalas"), 0)::bigint AS "sales",
               coalesce(sum(e."commission_halalas"), 0)::bigint AS "commission"
        FROM "vendor_ledger_entries" e
        JOIN "vendor_accounts" a ON a."id" = e."account_id"
        WHERE e."kind" IN ('sale', 'refund')
          ${range.start === null ? Prisma.empty : Prisma.sql`AND e."created_at" >= ${range.start}`}
          ${range.end === null ? Prisma.empty : Prisma.sql`AND e."created_at" < ${range.end}`}
        GROUP BY 1`,
    );
    return rows.map((row) => ({
      key: row.key,
      orders: row.orders,
      sales: Money.of(Number(row.sales)),
      commission: Money.zero().subtract(Money.of(Number(row.commission))),
    }));
  }

  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

/** The `where` of entries created in the range. */
function createdIn(range: InstantRange) {
  return range.start === null && range.end === null
    ? {}
    : {
        createdAt: {
          ...(range.start === null ? {} : { gte: range.start }),
          ...(range.end === null ? {} : { lt: range.end }),
        },
      };
}

/** The `where` of the accounts a balances filter keeps. */
function accountsKept(filter: BalanceFilter) {
  if (filter.kind === 'all') return {};
  if (filter.kind === 'only')
    return { vendorId: { in: [...filter.vendorIds] } };
  return {
    vendorId: { notIn: [...filter.vendorIds] },
    balanceHalalas: filter.positive ? { gt: 0 } : { lte: 0 },
  };
}
