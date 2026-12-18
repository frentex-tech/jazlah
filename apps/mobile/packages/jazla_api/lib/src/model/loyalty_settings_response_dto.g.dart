// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'loyalty_settings_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LoyaltySettingsResponseDto _$LoyaltySettingsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('LoyaltySettingsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'pointsPerRiyal',
      'halalasPerPoint',
      'minimumRedeemPoints',
      'maxRedeemPercent',
      'expiryDays',
      'storyPublishedPoints',
      'ratingPoints',
      'referralPoints',
      'charityContributionPoints',
    ],
  );
  final val = LoyaltySettingsResponseDto(
    pointsPerRiyal: $checkedConvert(
      'pointsPerRiyal',
      (v) => (v as num).toInt(),
    ),
    halalasPerPoint: $checkedConvert(
      'halalasPerPoint',
      (v) => (v as num).toInt(),
    ),
    minimumRedeemPoints: $checkedConvert(
      'minimumRedeemPoints',
      (v) => (v as num).toInt(),
    ),
    maxRedeemPercent: $checkedConvert(
      'maxRedeemPercent',
      (v) => (v as num).toInt(),
    ),
    expiryDays: $checkedConvert('expiryDays', (v) => (v as num).toInt()),
    storyPublishedPoints: $checkedConvert(
      'storyPublishedPoints',
      (v) => (v as num).toInt(),
    ),
    ratingPoints: $checkedConvert('ratingPoints', (v) => (v as num).toInt()),
    referralPoints: $checkedConvert(
      'referralPoints',
      (v) => (v as num).toInt(),
    ),
    charityContributionPoints: $checkedConvert(
      'charityContributionPoints',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$LoyaltySettingsResponseDtoToJson(
  LoyaltySettingsResponseDto instance,
) => <String, dynamic>{
  'pointsPerRiyal': instance.pointsPerRiyal,
  'halalasPerPoint': instance.halalasPerPoint,
  'minimumRedeemPoints': instance.minimumRedeemPoints,
  'maxRedeemPercent': instance.maxRedeemPercent,
  'expiryDays': instance.expiryDays,
  'storyPublishedPoints': instance.storyPublishedPoints,
  'ratingPoints': instance.ratingPoints,
  'referralPoints': instance.referralPoints,
  'charityContributionPoints': instance.charityContributionPoints,
};
