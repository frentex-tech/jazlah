import type { LoyaltySettings } from '../domain/loyalty-settings.type';
import type { LoyaltyTierStatus } from '../domain/loyalty-tier-status.type';
import type { PointsBalance } from '../domain/points-balance.type';

/** A customer's points and the rules that apply to them. */
export type PointsView = Readonly<{
  balance: PointsBalance;
  tier: LoyaltyTierStatus;
  settings: LoyaltySettings;
}>;
