// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'freshness_media_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FreshnessMediaResponseDto _$FreshnessMediaResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FreshnessMediaResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'url', 'contentType']);
  final val = FreshnessMediaResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    url: $checkedConvert('url', (v) => v as String),
    contentType: $checkedConvert('contentType', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$FreshnessMediaResponseDtoToJson(
  FreshnessMediaResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'url': instance.url,
  'contentType': instance.contentType,
};
