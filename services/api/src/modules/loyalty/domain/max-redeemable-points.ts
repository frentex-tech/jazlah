import type { Money } from '@common/money/money';
import type { LoyaltySettings } from './loyalty-settings.type';

/**
 * The most points one order may redeem: worth at most `maxRedeemPercent` of its items
 * after the coupon (never the delivery fee), in whole points, rounded down.
 */
export function maxRedeemablePoints(
  items: Money,
  settings: Pick<LoyaltySettings, 'maxRedeemPercent' | 'halalasPerPoint'>,
): number {
  return items
    .multiplyByFractionDown(settings.maxRedeemPercent, 100)
    .multiplyByFractionDown(1, settings.halalasPerPoint).halalas;
}
