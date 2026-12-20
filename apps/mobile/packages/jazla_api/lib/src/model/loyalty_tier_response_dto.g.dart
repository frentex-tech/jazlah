// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'loyalty_tier_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LoyaltyTierResponseDto _$LoyaltyTierResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('LoyaltyTierResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'current',
      'nextTier',
      'pointsToNext',
      'earnedPoints12m',
      'nextThreshold',
    ],
  );
  final val = LoyaltyTierResponseDto(
    current: $checkedConvert(
      'current',
      (v) => $enumDecode(
        _$LoyaltyTierEnumMap,
        v,
        unknownValue: LoyaltyTier.unknownDefaultOpenApi,
      ),
    ),
    nextTier: $checkedConvert(
      'nextTier',
      (v) => $enumDecodeNullable(
        _$LoyaltyTierEnumMap,
        v,
        unknownValue: LoyaltyTier.unknownDefaultOpenApi,
      ),
    ),
    pointsToNext: $checkedConvert('pointsToNext', (v) => (v as num?)?.toInt()),
    earnedPoints12m: $checkedConvert(
      'earnedPoints12m',
      (v) => (v as num).toInt(),
    ),
    nextThreshold: $checkedConvert(
      'nextThreshold',
      (v) => (v as num?)?.toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$LoyaltyTierResponseDtoToJson(
  LoyaltyTierResponseDto instance,
) => <String, dynamic>{
  'current': _$LoyaltyTierEnumMap[instance.current]!,
  'nextTier': _$LoyaltyTierEnumMap[instance.nextTier],
  'pointsToNext': instance.pointsToNext,
  'earnedPoints12m': instance.earnedPoints12m,
  'nextThreshold': instance.nextThreshold,
};

const _$LoyaltyTierEnumMap = {
  LoyaltyTier.silver: 'silver',
  LoyaltyTier.gold: 'gold',
  LoyaltyTier.platinum: 'platinum',
  LoyaltyTier.unknownDefaultOpenApi: 'unknown_default_open_api',
};
