// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_type_ref_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionTypeRefResponseDto _$OccasionTypeRefResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionTypeRefResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'code', 'name']);
  final val = OccasionTypeRefResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    code: $checkedConvert('code', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$OccasionTypeRefResponseDtoToJson(
  OccasionTypeRefResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'code': instance.code,
  'name': instance.name.toJson(),
};
