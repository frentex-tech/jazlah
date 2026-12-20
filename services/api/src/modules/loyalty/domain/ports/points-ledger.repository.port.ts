import type { POINTS_BONUS_ACTIONS } from '../points-bonus-actions.constants';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { LoyaltySummary } from '../loyalty-summary.type';
import type { NewPointsTransaction } from '../new-points-transaction.type';
import type { PointsLedgerTotals } from '../points-ledger-totals.type';
import type { PointsTransaction } from '../points-transaction.type';

export const POINTS_LEDGER = Symbol('POINTS_LEDGER');

/** The points ledger (tables `points_accounts`, `points_transactions`): insert-only entries and the balance they sum to. */
export interface PointsLedgerRepository {
  /** The customer's balance with their account row locked for the rest of the transaction (created at 0 if absent). */
  lockAccount(userId: string): Promise<number>;

  /** The balance now, without a lock; 0 for none. */
  balanceOf(userId: string): Promise<number>;

  /** The entry made with this key; null for none. */
  findByKey(idempotencyKey: string): Promise<PointsTransaction | null>;

  /** Appends an entry and sets the account's balance to `balanceAfterPoints`. Call after `lockAccount`. */
  append(
    entry: NewPointsTransaction,
    balanceAfterPoints: number,
  ): Promise<PointsTransaction>;

  /** One page of the customer's entries, newest first. */
  list(userId: string, page: PageRequest): Promise<Page<PointsTransaction>>;

  /** The points taken back so far from what the order earned (its negative reversal entries), as a positive number. */
  earnTakenBack(orderId: string): Promise<number>;

  /** Points the customer earned since `since` (earn and bonus entries, less earn taken back); expired ones still count. */
  earnedSince(userId: string, since: Date): Promise<number>;

  /** `earnedSince` for each of `userIds`; a customer who earned nothing is left out. */
  earnedSinceEach(
    userIds: readonly string[],
    since: Date,
  ): Promise<ReadonlyMap<string, number>>;

  /** The expiry totals of one customer at `at`. */
  totalsAt(userId: string, at: Date): Promise<PointsLedgerTotals>;

  /** The earliest expiry after `from` and at or before `to` among points added; null for none. */
  earliestExpiryBetween(
    userId: string,
    from: Date,
    to: Date,
  ): Promise<Date | null>;

  /** Up to `limit` customers holding points with points added that expired at or before `at`, by id after `afterUserId`. */
  holdersWithExpiredPoints(
    at: Date,
    afterUserId: string | null,
    limit: number,
  ): Promise<string[]>;

  /** The points of every `action` bonus given since `since` (keys `bonus:<action>:…`). */
  bonusPointsSince(
    action: (typeof POINTS_BONUS_ACTIONS)[number],
    since: Date,
  ): Promise<number>;

  /** The programme's totals now. */
  summary(): Promise<LoyaltySummary>;
}
