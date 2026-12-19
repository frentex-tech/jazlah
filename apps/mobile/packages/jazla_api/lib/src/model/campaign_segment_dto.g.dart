// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'campaign_segment_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CampaignSegmentDto _$CampaignSegmentDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CampaignSegmentDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['kind']);
      final val = CampaignSegmentDto(
        kind: $checkedConvert(
          'kind',
          (v) => $enumDecode(
            _$CampaignSegmentDtoKindEnumEnumMap,
            v,
            unknownValue: CampaignSegmentDtoKindEnum.unknownDefaultOpenApi,
          ),
        ),
        days: $checkedConvert('days', (v) => (v as num?)?.toInt()),
        tier: $checkedConvert(
          'tier',
          (v) => $enumDecodeNullable(
            _$CampaignSegmentDtoTierEnumEnumMap,
            v,
            unknownValue: CampaignSegmentDtoTierEnum.unknownDefaultOpenApi,
          ),
        ),
        city: $checkedConvert('city', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$CampaignSegmentDtoToJson(CampaignSegmentDto instance) =>
    <String, dynamic>{
      'kind': _$CampaignSegmentDtoKindEnumEnumMap[instance.kind]!,
      'days': ?instance.days,
      'tier': ?_$CampaignSegmentDtoTierEnumEnumMap[instance.tier],
      'city': ?instance.city,
    };

const _$CampaignSegmentDtoKindEnumEnumMap = {
  CampaignSegmentDtoKindEnum.all: 'all',
  CampaignSegmentDtoKindEnum.orderedWithinDays: 'ordered_within_days',
  CampaignSegmentDtoKindEnum.neverOrdered: 'never_ordered',
  CampaignSegmentDtoKindEnum.loyaltyTier: 'loyalty_tier',
  CampaignSegmentDtoKindEnum.city: 'city',
  CampaignSegmentDtoKindEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$CampaignSegmentDtoTierEnumEnumMap = {
  CampaignSegmentDtoTierEnum.silver: 'silver',
  CampaignSegmentDtoTierEnum.gold: 'gold',
  CampaignSegmentDtoTierEnum.platinum: 'platinum',
  CampaignSegmentDtoTierEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
