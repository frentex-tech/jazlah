// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'campaign_segment_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CampaignSegmentResponseDto _$CampaignSegmentResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CampaignSegmentResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['kind', 'days', 'tier', 'city']);
  final val = CampaignSegmentResponseDto(
    kind: $checkedConvert(
      'kind',
      (v) => $enumDecode(
        _$CampaignSegmentResponseDtoKindEnumEnumMap,
        v,
        unknownValue: CampaignSegmentResponseDtoKindEnum.unknownDefaultOpenApi,
      ),
    ),
    days: $checkedConvert('days', (v) => (v as num?)?.toInt()),
    tier: $checkedConvert(
      'tier',
      (v) => $enumDecodeNullable(
        _$CampaignSegmentResponseDtoTierEnumEnumMap,
        v,
        unknownValue: CampaignSegmentResponseDtoTierEnum.unknownDefaultOpenApi,
      ),
    ),
    city: $checkedConvert('city', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$CampaignSegmentResponseDtoToJson(
  CampaignSegmentResponseDto instance,
) => <String, dynamic>{
  'kind': _$CampaignSegmentResponseDtoKindEnumEnumMap[instance.kind]!,
  'days': instance.days,
  'tier': _$CampaignSegmentResponseDtoTierEnumEnumMap[instance.tier],
  'city': instance.city,
};

const _$CampaignSegmentResponseDtoKindEnumEnumMap = {
  CampaignSegmentResponseDtoKindEnum.all: 'all',
  CampaignSegmentResponseDtoKindEnum.orderedWithinDays: 'ordered_within_days',
  CampaignSegmentResponseDtoKindEnum.neverOrdered: 'never_ordered',
  CampaignSegmentResponseDtoKindEnum.loyaltyTier: 'loyalty_tier',
  CampaignSegmentResponseDtoKindEnum.city: 'city',
  CampaignSegmentResponseDtoKindEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$CampaignSegmentResponseDtoTierEnumEnumMap = {
  CampaignSegmentResponseDtoTierEnum.silver: 'silver',
  CampaignSegmentResponseDtoTierEnum.gold: 'gold',
  CampaignSegmentResponseDtoTierEnum.platinum: 'platinum',
  CampaignSegmentResponseDtoTierEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
