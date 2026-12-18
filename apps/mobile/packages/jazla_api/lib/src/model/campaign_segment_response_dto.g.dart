// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'campaign_segment_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CampaignSegmentResponseDto _$CampaignSegmentResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CampaignSegmentResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['kind', 'city', 'lastOrderBefore']);
  final val = CampaignSegmentResponseDto(
    kind: $checkedConvert(
      'kind',
      (v) => $enumDecode(
        _$CampaignSegmentResponseDtoKindEnumEnumMap,
        v,
        unknownValue: CampaignSegmentResponseDtoKindEnum.unknownDefaultOpenApi,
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

Map<String, dynamic> _$CampaignSegmentResponseDtoToJson(
  CampaignSegmentResponseDto instance,
) => <String, dynamic>{
  'kind': _$CampaignSegmentResponseDtoKindEnumEnumMap[instance.kind]!,
  'city': instance.city,
  'lastOrderBefore': instance.lastOrderBefore?.toIso8601String(),
};

const _$CampaignSegmentResponseDtoKindEnumEnumMap = {
  CampaignSegmentResponseDtoKindEnum.all: 'all',
  CampaignSegmentResponseDtoKindEnum.city: 'city',
  CampaignSegmentResponseDtoKindEnum.hasOrdered: 'has_ordered',
  CampaignSegmentResponseDtoKindEnum.neverOrdered: 'never_ordered',
  CampaignSegmentResponseDtoKindEnum.lastOrderBefore: 'last_order_before',
  CampaignSegmentResponseDtoKindEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
