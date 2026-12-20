// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cms_link_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CmsLinkDto _$CmsLinkDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CmsLinkDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['kind']);
      final val = CmsLinkDto(
        kind: $checkedConvert(
          'kind',
          (v) => $enumDecode(
            _$CmsLinkDtoKindEnumEnumMap,
            v,
            unknownValue: CmsLinkDtoKindEnum.unknownDefaultOpenApi,
          ),
        ),
        id: $checkedConvert('id', (v) => v as String?),
        url: $checkedConvert('url', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$CmsLinkDtoToJson(CmsLinkDto instance) =>
    <String, dynamic>{
      'kind': _$CmsLinkDtoKindEnumEnumMap[instance.kind]!,
      'id': ?instance.id,
      'url': ?instance.url,
    };

const _$CmsLinkDtoKindEnumEnumMap = {
  CmsLinkDtoKindEnum.product: 'product',
  CmsLinkDtoKindEnum.category: 'category',
  CmsLinkDtoKindEnum.store: 'store',
  CmsLinkDtoKindEnum.url: 'url',
  CmsLinkDtoKindEnum.occasions: 'occasions',
  CmsLinkDtoKindEnum.visits: 'visits',
  CmsLinkDtoKindEnum.feed: 'feed',
  CmsLinkDtoKindEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
