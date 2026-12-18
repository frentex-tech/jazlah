import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { balanceAfter } from '../domain/balance-after';
import { maxRedeemablePoints } from '../domain/max-redeemable-points';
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

/**
 * What `points` take off an order whose items after the coupon come to `items`
 * (checkout, LOY-API-1), checked under the customer's account lock, which it keeps for
 * the caller's transaction (`RedeemOrderPointsUseCase` records the use in it):
 * FEATURE_DISABLED while the `loyalty` flag is off; POINTS_REDEMPTION_OUT_OF_RANGE
 * (`details.minimumPoints`, `details.maximumPoints`) below `minimumRedeemPoints` or worth
 * more than `maxRedeemPercent` of the items; POINTS_INSUFFICIENT beyond the balance.
 * Call inside a transaction.
 */
@Injectable()
export class PricePointsRedemptionUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
    @Inject(LOYALTY_SETTINGS)
    private readonly settings: LoyaltySettingsRepository,
    @Inject(LOYALTY_FEATURE) private readonly feature: LoyaltyFeature,
  ) {}

  async execute(userId: string, points: number, items: Money): Promise<Money> {
    if (!(await this.feature.isEnabled())) {
      throw new AppError(ErrorCode.FEATURE_DISABLED, {
        details: { feature: 'loyalty' },
      });
    }
    const settings = await this.settings.get();
    const maximumPoints = maxRedeemablePoints(items, settings);
    if (points < settings.minimumRedeemPoints || points > maximumPoints) {
      throw new AppError(ErrorCode.POINTS_REDEMPTION_OUT_OF_RANGE, {
        details: {
          minimumPoints: settings.minimumRedeemPoints,
          maximumPoints,
        },
      });
    }
    balanceAfter(await this.ledger.lockAccount(userId), -points);
    return Money.of(settings.halalasPerPoint).multiply(points);
  }
}
