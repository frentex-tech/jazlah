import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { loyaltyTierOf } from '../domain/loyalty-tier-of';
import type { LoyaltyTier } from '../domain/loyalty-tier.type';
import { LOYALTY_TIER_WINDOW_DAYS } from '../domain/loyalty-tier-window-days.constants';
import {
  LOYALTY_SETTINGS,
  type LoyaltySettingsRepository,
} from '../domain/ports/loyalty-settings.repository.port';
import {
  POINTS_LEDGER,
  type PointsLedgerRepository,
} from '../domain/ports/points-ledger.repository.port';

const DAY_MS = 86_400_000;

/** Those of `userIds` in `tier` now, on the same window and thresholds as the points read (a campaign's tier segment). */
@Injectable()
export class GetLoyaltyTierMembersUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
    @Inject(LOYALTY_SETTINGS)
    private readonly settings: LoyaltySettingsRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    userIds: readonly string[],
    tier: LoyaltyTier,
  ): Promise<string[]> {
    const since = new Date(
      this.clock.now().getTime() - LOYALTY_TIER_WINDOW_DAYS * DAY_MS,
    );
    const [rules, earned] = await Promise.all([
      this.settings.get(),
      this.ledger.earnedSinceEach(userIds, since),
    ]);
    return userIds.filter(
      (userId) =>
        loyaltyTierOf(earned.get(userId) ?? 0, rules).current === tier,
    );
  }
}
