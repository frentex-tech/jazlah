import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { balanceAfter } from '../domain/balance-after';
import type { LoyaltySettings } from '../domain/loyalty-settings.type';
import type { POINTS_BONUS_ACTIONS } from '../domain/points-bonus-actions.constants';
import {
  LOYALTY_FEATURE,
  type LoyaltyFeature,
} from '../domain/ports/loyalty-feature.port';
import {
  LOYALTY_SETTINGS,
  type LoyaltySettingsRepository,
} from '../domain/ports/loyalty-settings.repository.port';
import {
  POINTS_LEDGER,
  type PointsLedgerRepository,
} from '../domain/ports/points-ledger.repository.port';

const POINTS_OF: Record<
  (typeof POINTS_BONUS_ACTIONS)[number],
  (settings: LoyaltySettings) => number
> = {
  story_published: (settings) => settings.storyPublishedPoints,
  rating: (settings) => settings.ratingPoints,
  referral: (settings) => settings.referralPoints,
  charity_contribution: (settings) => settings.charityContributionPoints,
};

/**
 * Credits the admin's bonus for an action (FR-LOY-04) once per thing that earned it
 * (`bonus:<action>:<reference>`), only while the `loyalty` flag is on and the bonus is
 * above 0; it expires `expiryDays` after today (Riyadh), as earned points do. Joins the
 * caller's transaction (the action's own write), under the account's lock.
 */
@Injectable()
export class AwardBonusPointsUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
    @Inject(LOYALTY_SETTINGS)
    private readonly settings: LoyaltySettingsRepository,
    @Inject(LOYALTY_FEATURE) private readonly feature: LoyaltyFeature,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    userId: string,
    action: (typeof POINTS_BONUS_ACTIONS)[number],
    reference: string,
  ): Promise<void> {
    if (!(await this.feature.isEnabled())) return;
    const settings = await this.settings.get();
    const points = POINTS_OF[action](settings);
    if (points <= 0) return;
    const key = `bonus:${action}:${reference}`;
    await this.transactions.run(async () => {
      const balance = await this.ledger.lockAccount(userId);
      if ((await this.ledger.findByKey(key)) !== null) return;
      const today = RiyadhCalendar.dateOf(this.clock.now());
      await this.ledger.append(
        {
          userId,
          type: 'bonus',
          points,
          orderId: null,
          note: null,
          expiresAt: RiyadhCalendar.startOf(
            RiyadhCalendar.addDays(today, settings.expiryDays),
          ),
          idempotencyKey: key,
        },
        balanceAfter(balance, points),
      );
    });
  }
}
