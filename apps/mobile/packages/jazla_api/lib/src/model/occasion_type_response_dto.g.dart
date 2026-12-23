// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_type_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionTypeResponseDto _$OccasionTypeResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionTypeResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['id', 'code', 'name', 'description', 'imageUrl'],
  );
  final val = OccasionTypeResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    code: $checkedConvert('code', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    description: $checkedConvert(
      'description',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    imageUrl: $checkedConvert('imageUrl', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$OccasionTypeResponseDtoToJson(
  OccasionTypeResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'code': instance.code,
  'name': instance.name.toJson(),
  'description': instance.description.toJson(),
  'imageUrl': instance.imageUrl,
};
