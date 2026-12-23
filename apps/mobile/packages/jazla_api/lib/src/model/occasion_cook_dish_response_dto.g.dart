// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_cook_dish_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionCookDishResponseDto _$OccasionCookDishResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionCookDishResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name', 'extraHalalas']);
  final val = OccasionCookDishResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    extraHalalas: $checkedConvert('extraHalalas', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$OccasionCookDishResponseDtoToJson(
  OccasionCookDishResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name.toJson(),
  'extraHalalas': instance.extraHalalas,
};
