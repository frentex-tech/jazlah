import { EXPIRING_SOON_DAYS } from '../domain/expiring-soon-days.constants';
import { loyaltyTierOf } from '../domain/loyalty-tier-of';
import { LOYALTY_TIER_WINDOW_DAYS } from '../domain/loyalty-tier-window-days.constants';
import type { LoyaltySettingsRepository } from '../domain/ports/loyalty-settings.repository.port';
import type { PointsLedgerRepository } from '../domain/ports/points-ledger.repository.port';
import { pointsDueToExpire } from '../domain/points-due-to-expire';
import type { PointsView } from './points-view.type';

const DAY_MS = 86_400_000;

/** A customer's balance, what expires in the next EXPIRING_SOON_DAYS days, their tier and the rules; shared by the customer's and the admin's reads. */
export async function readPoints(
  ledger: PointsLedgerRepository,
  settings: LoyaltySettingsRepository,
  userId: string,
  now: Date,
): Promise<PointsView> {
  const soon = new Date(now.getTime() + EXPIRING_SOON_DAYS * DAY_MS);
  const tierSince = new Date(now.getTime() - LOYALTY_TIER_WINDOW_DAYS * DAY_MS);
  const [balancePoints, totals, rules, earned] = await Promise.all([
    ledger.balanceOf(userId),
    ledger.totalsAt(userId, soon),
    settings.get(),
    ledger.earnedSince(userId, tierSince),
  ]);
  const expiringPoints = Math.min(balancePoints, pointsDueToExpire(totals));
  return {
    balance: {
      balancePoints,
      expiringPoints,
      expiringAt:
        expiringPoints === 0
          ? null
          : await ledger.earliestExpiryBetween(userId, now, soon),
    },
    tier: loyaltyTierOf(earned, rules),
    settings: rules,
  };
}
