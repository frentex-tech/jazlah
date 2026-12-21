import { Inject, Injectable } from '@nestjs/common';
import type { Money } from '@common/money/money';
import { pointsForAmount } from '../domain/points-for-amount';
import {
  LOYALTY_FEATURE,
  type LoyaltyFeature,
} from '../domain/ports/loyalty-feature.port';
import {
  LOYALTY_SETTINGS,
  type LoyaltySettingsRepository,
} from '../domain/ports/loyalty-settings.repository.port';

/**
 * The points each amount would earn under today's earn rule, as an order of it earns
 * them (LOY-API-1: a product's `pointsToEarn` from its cheapest order); null while the
 * `loyalty` flag is off (nothing is earned then).
 */
@Injectable()
export class ReadPointsToEarnUseCase {
  constructor(
    @Inject(LOYALTY_FEATURE) private readonly feature: LoyaltyFeature,
    @Inject(LOYALTY_SETTINGS)
    private readonly settings: LoyaltySettingsRepository,
  ) {}

  async execute(amounts: readonly Money[]): Promise<number[] | null> {
    if (!(await this.feature.isEnabled())) return null;
    const { pointsPerRiyal } = await this.settings.get();
    return amounts.map((amount) => pointsForAmount(amount, pointsPerRiyal));
  }
}
