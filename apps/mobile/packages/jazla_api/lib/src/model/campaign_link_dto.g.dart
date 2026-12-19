// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'campaign_link_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CampaignLinkDto _$CampaignLinkDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CampaignLinkDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['kind', 'id']);
      final val = CampaignLinkDto(
        kind: $checkedConvert(
          'kind',
          (v) => $enumDecode(
            _$CampaignLinkDtoKindEnumEnumMap,
            v,
            unknownValue: CampaignLinkDtoKindEnum.unknownDefaultOpenApi,
          ),
        ),
        id: $checkedConvert('id', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$CampaignLinkDtoToJson(CampaignLinkDto instance) =>
    <String, dynamic>{
      'kind': _$CampaignLinkDtoKindEnumEnumMap[instance.kind]!,
      'id': instance.id,
    };

const _$CampaignLinkDtoKindEnumEnumMap = {
  CampaignLinkDtoKindEnum.product: 'product',
  CampaignLinkDtoKindEnum.category: 'category',
  CampaignLinkDtoKindEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
