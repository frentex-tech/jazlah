// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cooking_courier_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookingCourierResponseDto _$CookingCourierResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CookingCourierResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['name', 'phone']);
  final val = CookingCourierResponseDto(
    name: $checkedConvert('name', (v) => v as String),
    phone: $checkedConvert('phone', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$CookingCourierResponseDtoToJson(
  CookingCourierResponseDto instance,
) => <String, dynamic>{'name': instance.name, 'phone': instance.phone};
