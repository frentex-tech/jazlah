// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_loyalty_tiers_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateLoyaltyTiersDto _$UpdateLoyaltyTiersDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UpdateLoyaltyTiersDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['goldTierPoints', 'platinumTierPoints'],
  );
  final val = UpdateLoyaltyTiersDto(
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

Map<String, dynamic> _$UpdateLoyaltyTiersDtoToJson(
  UpdateLoyaltyTiersDto instance,
) => <String, dynamic>{
  'goldTierPoints': instance.goldTierPoints,
  'platinumTierPoints': instance.platinumTierPoints,
};
