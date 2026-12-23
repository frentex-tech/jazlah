// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cook_option_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookOptionDto _$CookOptionDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CookOptionDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['dishId', 'extraPriceHalalas']);
      final val = CookOptionDto(
        dishId: $checkedConvert('dishId', (v) => v as String),
        extraPriceHalalas: $checkedConvert(
          'extraPriceHalalas',
          (v) => v as num,
        ),
      );
      return val;
    });

Map<String, dynamic> _$CookOptionDtoToJson(CookOptionDto instance) =>
    <String, dynamic>{
      'dishId': instance.dishId,
      'extraPriceHalalas': instance.extraPriceHalalas,
    };
