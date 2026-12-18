import { Money } from '@common/money/money';
import type { PointsView } from '../application/points-view.type';
import { POINTS_BONUS_ACTIONS } from '../domain/points-bonus-actions.constants';
import type { PointsResponseDto } from './dto/points-response.dto';

export function toPointsResponse({
  balance,
  tier,
  settings,
}: PointsView): PointsResponseDto {
  const bonus = {
    story_published: settings.storyPublishedPoints,
    rating: settings.ratingPoints,
    referral: settings.referralPoints,
    charity_contribution: settings.charityContributionPoints,
  } as const;
  return {
    balancePoints: balance.balancePoints,
    balanceValueHalalas: Money.of(settings.halalasPerPoint).multiply(
      balance.balancePoints,
    ).halalas,
    expiringPoints: balance.expiringPoints,
    expiringAt: balance.expiringAt?.toISOString() ?? null,
    tier: { ...tier },
    pointsPerRiyal: settings.pointsPerRiyal,
    halalasPerPoint: settings.halalasPerPoint,
    minimumRedeemPoints: settings.minimumRedeemPoints,
    maxRedeemPercent: settings.maxRedeemPercent,
    bonusActions: POINTS_BONUS_ACTIONS.map((action) => ({
      action,
      points: bonus[action],
    })),
  };
}
