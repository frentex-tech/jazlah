import type { LoyaltySettings } from '../domain/loyalty-settings.type';
import type { LoyaltySettingsResponseDto } from './dto/loyalty-settings-response.dto';

/** The earning and redeeming rules; the tier thresholds have their own route. */
export function toLoyaltySettingsResponse(
  settings: LoyaltySettings,
): LoyaltySettingsResponseDto {
  return {
    pointsPerRiyal: settings.pointsPerRiyal,
    halalasPerPoint: settings.halalasPerPoint,
    minimumRedeemPoints: settings.minimumRedeemPoints,
    maxRedeemPercent: settings.maxRedeemPercent,
    expiryDays: settings.expiryDays,
    storyPublishedPoints: settings.storyPublishedPoints,
    ratingPoints: settings.ratingPoints,
    referralPoints: settings.referralPoints,
    charityContributionPoints: settings.charityContributionPoints,
  };
}
