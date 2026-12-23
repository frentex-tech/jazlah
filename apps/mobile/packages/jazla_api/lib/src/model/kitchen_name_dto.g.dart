// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_name_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenNameDto _$KitchenNameDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('KitchenNameDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['ar', 'en']);
      final val = KitchenNameDto(
        ar: $checkedConvert('ar', (v) => v as String),
        en: $checkedConvert('en', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$KitchenNameDtoToJson(KitchenNameDto instance) =>
    <String, dynamic>{'ar': instance.ar, 'en': instance.en};
