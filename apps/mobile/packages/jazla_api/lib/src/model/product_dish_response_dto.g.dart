// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'product_dish_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ProductDishResponseDto _$ProductDishResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ProductDishResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name']);
  final val = ProductDishResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$ProductDishResponseDtoToJson(
  ProductDishResponseDto instance,
) => <String, dynamic>{'id': instance.id, 'name': instance.name.toJson()};
