// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_named_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionNamedResponseDto _$OccasionNamedResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionNamedResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name']);
  final val = OccasionNamedResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$OccasionNamedResponseDtoToJson(
  OccasionNamedResponseDto instance,
) => <String, dynamic>{'id': instance.id, 'name': instance.name.toJson()};
