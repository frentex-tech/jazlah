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
        city: $checkedConvert('city', (v) => v as String?),
        lastOrderBefore: $checkedConvert(
          'lastOrderBefore',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$CampaignSegmentDtoToJson(CampaignSegmentDto instance) =>
    <String, dynamic>{
      'kind': _$CampaignSegmentDtoKindEnumEnumMap[instance.kind]!,
      'city': ?instance.city,
      'lastOrderBefore': ?instance.lastOrderBefore?.toIso8601String(),
    };

const _$CampaignSegmentDtoKindEnumEnumMap = {
  CampaignSegmentDtoKindEnum.all: 'all',
  CampaignSegmentDtoKindEnum.city: 'city',
  CampaignSegmentDtoKindEnum.hasOrdered: 'has_ordered',
  CampaignSegmentDtoKindEnum.neverOrdered: 'never_ordered',
  CampaignSegmentDtoKindEnum.lastOrderBefore: 'last_order_before',
  CampaignSegmentDtoKindEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
