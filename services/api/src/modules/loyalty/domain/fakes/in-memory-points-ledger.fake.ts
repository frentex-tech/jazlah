import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { LoyaltySummary } from '../loyalty-summary.type';
import type { NewPointsTransaction } from '../new-points-transaction.type';
import type { PointsLedgerTotals } from '../points-ledger-totals.type';
import type { PointsTransaction } from '../points-transaction.type';
import type { PointsLedgerRepository } from '../ports/points-ledger.repository.port';

type Stored = PointsTransaction & { idempotencyKey: string };

/**
 * PointsLedgerRepository in memory (unit tests only): ids are counters, keys unique (as
 * `points_transactions_idempotency_key_key`), balances kept per customer as the account
 * rows are; `locks` counts the account locks taken.
 */
export class InMemoryPointsLedger implements PointsLedgerRepository {
  rows: readonly Stored[] = [];
  balances = new Map<string, number>();
  locks = 0;
  private nextId = 1;

  constructor(private readonly now: () => Date = () => new Date(0)) {}

  lockAccount(userId: string): Promise<number> {
    this.locks += 1;
    return Promise.resolve(this.balances.get(userId) ?? 0);
  }

  balanceOf(userId: string): Promise<number> {
    return Promise.resolve(this.balances.get(userId) ?? 0);
  }

  findByKey(idempotencyKey: string): Promise<PointsTransaction | null> {
    return Promise.resolve(
      this.rows.find((row) => row.idempotencyKey === idempotencyKey) ?? null,
    );
  }

  append(
    entry: NewPointsTransaction,
    balanceAfterPoints: number,
  ): Promise<PointsTransaction> {
    if (this.rows.some((row) => row.idempotencyKey === entry.idempotencyKey))
      return Promise.reject(new Error(`duplicate ${entry.idempotencyKey}`));
    const row: Stored = {
      id: `points-${this.nextId++}`,
      userId: entry.userId,
      type: entry.type,
      points: entry.points,
      balanceAfterPoints,
      orderId: entry.orderId,
      note: entry.note,
      expiresAt: entry.expiresAt,
      createdAt: this.now(),
      idempotencyKey: entry.idempotencyKey,
    };
    this.rows = [...this.rows, row];
    this.balances.set(entry.userId, balanceAfterPoints);
    return Promise.resolve(row);
  }

  list(userId: string, page: PageRequest): Promise<Page<PointsTransaction>> {
    return Promise.resolve(
      keysetPage(
        this.rows.filter((row) => row.userId === userId),
        page,
      ),
    );
  }

  bonusPointsSince(action: string, since: Date): Promise<number> {
    return Promise.resolve(
      this.rows
        .filter(
          (row) =>
            row.type === 'bonus' &&
            row.createdAt >= since &&
            row.idempotencyKey.startsWith(`bonus:${action}:`),
        )
        .reduce((sum, row) => sum + row.points, 0),
    );
  }

  earnTakenBack(orderId: string): Promise<number> {
    return Promise.resolve(
      -this.rows
        .filter(
          (row) =>
            row.orderId === orderId &&
            row.type === 'reversal' &&
            row.points < 0,
        )
        .reduce((total, row) => total + row.points, 0),
    );
  }

  earnedSince(userId: string, since: Date): Promise<number> {
    return Promise.resolve(
      this.rows
        .filter(
          (row) =>
            row.userId === userId &&
            row.createdAt >= since &&
            (row.type === 'earn' ||
              row.type === 'bonus' ||
              (row.type === 'reversal' && row.points < 0)),
        )
        .reduce((total, row) => total + row.points, 0),
    );
  }

  async earnedSinceEach(
    userIds: readonly string[],
    since: Date,
  ): Promise<ReadonlyMap<string, number>> {
    const earned = new Map<string, number>();
    for (const userId of userIds) {
      if (this.rows.some((row) => row.userId === userId))
        earned.set(userId, await this.earnedSince(userId, since));
    }
    return earned;
  }

  totalsAt(userId: string, at: Date): Promise<PointsLedgerTotals> {
    const mine = this.rows.filter((row) => row.userId === userId);
    const sum = (rows: readonly Stored[]) =>
      rows.reduce((total, row) => total + Math.abs(row.points), 0);
    return Promise.resolve({
      expiringCredits: sum(
        mine.filter(
          (row) =>
            row.points > 0 && row.expiresAt !== null && row.expiresAt <= at,
        ),
      ),
      spent: sum(mine.filter((row) => row.points < 0 && row.type !== 'expire')),
      expired: sum(mine.filter((row) => row.type === 'expire')),
    });
  }

  earliestExpiryBetween(
    userId: string,
    from: Date,
    to: Date,
  ): Promise<Date | null> {
    const dates = this.rows
      .filter(
        (row) =>
          row.userId === userId &&
          row.points > 0 &&
          row.expiresAt !== null &&
          row.expiresAt > from &&
          row.expiresAt <= to,
      )
      .map((row) => row.expiresAt as Date)
      .sort((a, b) => a.getTime() - b.getTime());
    return Promise.resolve(dates[0] ?? null);
  }

  holdersWithExpiredPoints(
    at: Date,
    afterUserId: string | null,
    limit: number,
  ): Promise<string[]> {
    const ids = [...this.balances.entries()]
      .filter(([, balance]) => balance > 0)
      .map(([userId]) => userId)
      .filter(
        (userId) =>
          (afterUserId === null || userId > afterUserId) &&
          this.rows.some(
            (row) =>
              row.userId === userId &&
              row.points > 0 &&
              row.expiresAt !== null &&
              row.expiresAt <= at,
          ),
      )
      .sort();
    return Promise.resolve(ids.slice(0, limit));
  }

  summary(): Promise<LoyaltySummary> {
    const total = (types: readonly string[]) =>
      this.rows
        .filter((row) => types.includes(row.type))
        .reduce((sum, row) => sum + row.points, 0);
    const balances = [...this.balances.values()];
    return Promise.resolve({
      issuedPoints: total(['earn', 'bonus', 'admin_credit']),
      redeemedPoints: Math.abs(total(['redeem'])),
      expiredPoints: Math.abs(total(['expire'])),
      outstandingPoints: balances.reduce((sum, balance) => sum + balance, 0),
      membersCount: balances.filter((balance) => balance > 0).length,
    });
  }
}
