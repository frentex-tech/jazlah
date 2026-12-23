// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cooking_named_ref_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookingNamedRefResponseDto _$CookingNamedRefResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CookingNamedRefResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name']);
  final val = CookingNamedRefResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$CookingNamedRefResponseDtoToJson(
  CookingNamedRefResponseDto instance,
) => <String, dynamic>{'id': instance.id, 'name': instance.name.toJson()};
