import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { LoyaltySummary } from '../domain/loyalty-summary.type';
import type { NewPointsTransaction } from '../domain/new-points-transaction.type';
import type { PointsLedgerTotals } from '../domain/points-ledger-totals.type';
import type { PointsTransaction } from '../domain/points-transaction.type';
import type { PointsLedgerRepository } from '../domain/ports/points-ledger.repository.port';
import { toPointsTransaction } from './points-transaction.mapper';

/**
 * `PointsLedgerRepository` on `points_accounts` and `points_transactions`. Entries are
 * only inserted (database.md 14); the account's balance is their sum, kept in the same
 * transaction under the account lock. A duplicate key never reaches the insert: every
 * writer checks `findByKey` under the lock first.
 */
@Injectable()
export class PrismaPointsLedgerRepository implements PointsLedgerRepository {
  constructor(private readonly db: DbContext) {}

  async lockAccount(userId: string): Promise<number> {
    await this.query(
      () => this.db.client.$executeRaw`
        INSERT INTO "points_accounts" ("user_id", "updated_at")
        VALUES (${userId}::uuid, now())
        ON CONFLICT ("user_id") DO NOTHING`,
    );
    const rows = await this.query(
      () => this.db.client.$queryRaw<{ balance_points: number }[]>`
        SELECT "balance_points" FROM "points_accounts"
        WHERE "user_id" = ${userId}::uuid FOR UPDATE`,
    );
    return rows[0]?.balance_points ?? 0;
  }

  async balanceOf(userId: string): Promise<number> {
    const account = await this.query(() =>
      this.db.client.pointsAccount.findUnique({
        where: { userId },
        select: { balancePoints: true },
      }),
    );
    return account?.balancePoints ?? 0;
  }

  async findByKey(idempotencyKey: string): Promise<PointsTransaction | null> {
    const row = await this.query(() =>
      this.db.client.pointsTransaction.findUnique({
        where: { idempotencyKey },
      }),
    );
    return row === null ? null : toPointsTransaction(row);
  }

  async append(
    entry: NewPointsTransaction,
    balanceAfterPoints: number,
  ): Promise<PointsTransaction> {
    const row = await this.query(() =>
      this.db.client.pointsTransaction.create({
        data: { ...entry, balanceAfterPoints },
      }),
    );
    await this.query(() =>
      this.db.client.pointsAccount.update({
        where: { userId: entry.userId },
        data: { balancePoints: balanceAfterPoints },
      }),
    );
    return toPointsTransaction(row);
  }

  async list(
    userId: string,
    page: PageRequest,
  ): Promise<Page<PointsTransaction>> {
    const rows = await this.query(() =>
      this.db.client.pointsTransaction.findMany({
        where: { userId, ...keysetAfter(page.cursor) },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    const found = toPage(rows, page.limit);
    return {
      items: found.items.map(toPointsTransaction),
      nextCursor: found.nextCursor,
    };
  }

  async earnTakenBack(orderId: string): Promise<number> {
    const { _sum } = await this.query(() =>
      this.db.client.pointsTransaction.aggregate({
        where: { orderId, type: 'reversal', points: { lt: 0 } },
        _sum: { points: true },
      }),
    );
    return -(_sum.points ?? 0);
  }

  async earnedSince(userId: string, since: Date): Promise<number> {
    const { _sum } = await this.query(() =>
      this.db.client.pointsTransaction.aggregate({
        where: {
          userId,
          createdAt: { gte: since },
          OR: [
            { type: { in: ['earn', 'bonus'] } },
            { type: 'reversal', points: { lt: 0 } },
          ],
        },
        _sum: { points: true },
      }),
    );
    return _sum.points ?? 0;
  }

  async earnedSinceEach(
    userIds: readonly string[],
    since: Date,
  ): Promise<ReadonlyMap<string, number>> {
    if (userIds.length === 0) return new Map();
    const rows = await this.query(() =>
      this.db.client.pointsTransaction.groupBy({
        by: ['userId'],
        where: {
          userId: { in: [...userIds] },
          createdAt: { gte: since },
          OR: [
            { type: { in: ['earn', 'bonus'] } },
            { type: 'reversal', points: { lt: 0 } },
          ],
        },
        _sum: { points: true },
      }),
    );
    return new Map(rows.map((row) => [row.userId, row._sum.points ?? 0]));
  }

  async totalsAt(userId: string, at: Date): Promise<PointsLedgerTotals> {
    const sum = (where: Prisma.PointsTransactionWhereInput) =>
      this.query(() =>
        this.db.client.pointsTransaction.aggregate({
          where: { userId, ...where },
          _sum: { points: true },
        }),
      ).then(({ _sum }) => Math.abs(_sum.points ?? 0));
    const [expiringCredits, spent, expired] = await Promise.all([
      sum({ points: { gt: 0 }, expiresAt: { lte: at } }),
      sum({ points: { lt: 0 }, type: { not: 'expire' } }),
      sum({ type: 'expire' }),
    ]);
    return { expiringCredits, spent, expired };
  }

  async earliestExpiryBetween(
    userId: string,
    from: Date,
    to: Date,
  ): Promise<Date | null> {
    const row = await this.query(() =>
      this.db.client.pointsTransaction.findFirst({
        where: { userId, points: { gt: 0 }, expiresAt: { gt: from, lte: to } },
        orderBy: { expiresAt: 'asc' },
        select: { expiresAt: true },
      }),
    );
    return row?.expiresAt ?? null;
  }

  async holdersWithExpiredPoints(
    at: Date,
    afterUserId: string | null,
    limit: number,
  ): Promise<string[]> {
    const rows = await this.query(() =>
      this.db.client.pointsAccount.findMany({
        where: {
          balancePoints: { gt: 0 },
          ...(afterUserId === null ? {} : { userId: { gt: afterUserId } }),
          user: {
            pointsTransactions: {
              some: { points: { gt: 0 }, expiresAt: { lte: at } },
            },
          },
        },
        orderBy: { userId: 'asc' },
        take: limit,
        select: { userId: true },
      }),
    );
    return rows.map((row) => row.userId);
  }

  async bonusPointsSince(action: string, since: Date): Promise<number> {
    const result = await this.query(() =>
      this.db.client.pointsTransaction.aggregate({
        where: {
          type: 'bonus',
          createdAt: { gte: since },
          idempotencyKey: { startsWith: `bonus:${action}:` },
        },
        _sum: { points: true },
      }),
    );
    return result._sum.points ?? 0;
  }

  async summary(): Promise<LoyaltySummary> {
    const [byType, accounts, members] = await Promise.all([
      this.query(() =>
        this.db.client.pointsTransaction.groupBy({
          by: ['type'],
          _sum: { points: true },
        }),
      ),
      this.query(() =>
        this.db.client.pointsAccount.aggregate({
          _sum: { balancePoints: true },
        }),
      ),
      this.query(() =>
        this.db.client.pointsAccount.count({
          where: { balancePoints: { gt: 0 } },
        }),
      ),
    ]);
    const total = (types: readonly string[]) =>
      byType
        .filter((row) => types.includes(row.type))
        .reduce((sum, row) => sum + (row._sum.points ?? 0), 0);
    return {
      issuedPoints: total(['earn', 'bonus', 'admin_credit']),
      redeemedPoints: Math.abs(total(['redeem'])),
      expiredPoints: Math.abs(total(['expire'])),
      outstandingPoints: accounts._sum.balancePoints ?? 0,
      membersCount: members,
    };
  }

  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
