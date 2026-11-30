// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'story_vendor_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StoryVendorResponseDto _$StoryVendorResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StoryVendorResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name', 'logoUrl']);
  final val = StoryVendorResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    logoUrl: $checkedConvert('logoUrl', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$StoryVendorResponseDtoToJson(
  StoryVendorResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name.toJson(),
  'logoUrl': instance.logoUrl,
};
