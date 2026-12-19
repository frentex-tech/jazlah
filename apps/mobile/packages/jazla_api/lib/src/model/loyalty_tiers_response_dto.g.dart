// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'loyalty_tiers_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LoyaltyTiersResponseDto _$LoyaltyTiersResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('LoyaltyTiersResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['goldTierPoints', 'platinumTierPoints'],
  );
  final val = LoyaltyTiersResponseDto(
    goldTierPoints: $checkedConvert(
      'goldTierPoints',
      (v) => (v as num).toInt(),
    ),
    platinumTierPoints: $checkedConvert(
      'platinumTierPoints',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$LoyaltyTiersResponseDtoToJson(
  LoyaltyTiersResponseDto instance,
) => <String, dynamic>{
  'goldTierPoints': instance.goldTierPoints,
  'platinumTierPoints': instance.platinumTierPoints,
};
