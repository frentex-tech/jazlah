// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'product_cook_option_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ProductCookOptionResponseDto _$ProductCookOptionResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ProductCookOptionResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'dishId',
      'name',
      'servesPeople',
      'extraPriceHalalas',
      'isActive',
    ],
  );
  final val = ProductCookOptionResponseDto(
    dishId: $checkedConvert('dishId', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    servesPeople: $checkedConvert('servesPeople', (v) => v as num),
    extraPriceHalalas: $checkedConvert('extraPriceHalalas', (v) => v as num),
    isActive: $checkedConvert('isActive', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$ProductCookOptionResponseDtoToJson(
  ProductCookOptionResponseDto instance,
) => <String, dynamic>{
  'dishId': instance.dishId,
  'name': instance.name.toJson(),
  'servesPeople': instance.servesPeople,
  'extraPriceHalalas': instance.extraPriceHalalas,
  'isActive': instance.isActive,
};
