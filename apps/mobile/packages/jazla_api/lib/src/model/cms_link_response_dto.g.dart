// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cms_link_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CmsLinkResponseDto _$CmsLinkResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CmsLinkResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['kind', 'id', 'url']);
      final val = CmsLinkResponseDto(
        kind: $checkedConvert(
          'kind',
          (v) => $enumDecode(
            _$CmsLinkResponseDtoKindEnumEnumMap,
            v,
            unknownValue: CmsLinkResponseDtoKindEnum.unknownDefaultOpenApi,
          ),
        ),
        id: $checkedConvert('id', (v) => v as String?),
        url: $checkedConvert('url', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$CmsLinkResponseDtoToJson(CmsLinkResponseDto instance) =>
    <String, dynamic>{
      'kind': _$CmsLinkResponseDtoKindEnumEnumMap[instance.kind]!,
      'id': instance.id,
      'url': instance.url,
    };

const _$CmsLinkResponseDtoKindEnumEnumMap = {
  CmsLinkResponseDtoKindEnum.product: 'product',
  CmsLinkResponseDtoKindEnum.category: 'category',
  CmsLinkResponseDtoKindEnum.store: 'store',
  CmsLinkResponseDtoKindEnum.url: 'url',
  CmsLinkResponseDtoKindEnum.occasions: 'occasions',
  CmsLinkResponseDtoKindEnum.visits: 'visits',
  CmsLinkResponseDtoKindEnum.feed: 'feed',
  CmsLinkResponseDtoKindEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
