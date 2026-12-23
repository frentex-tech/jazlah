// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dish_name_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DishNameDto _$DishNameDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DishNameDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['ar', 'en']);
      final val = DishNameDto(
        ar: $checkedConvert('ar', (v) => v as String),
        en: $checkedConvert('en', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$DishNameDtoToJson(DishNameDto instance) =>
    <String, dynamic>{'ar': instance.ar, 'en': instance.en};
