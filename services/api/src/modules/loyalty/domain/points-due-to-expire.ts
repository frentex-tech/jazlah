import type { PointsLedgerTotals } from './points-ledger-totals.type';

/**
 * How many more points expire at the instant of `totals`: points are spent soonest
 * expiring first, so what was spent comes off the expiring points before they expire.
 * Never negative.
 */
export function pointsDueToExpire(totals: PointsLedgerTotals): number {
  return Math.max(
    0,
    Math.max(0, totals.expiringCredits - totals.spent) - totals.expired,
  );
}
