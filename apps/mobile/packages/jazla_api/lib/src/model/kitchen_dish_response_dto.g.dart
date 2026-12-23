// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_dish_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenDishResponseDto _$KitchenDishResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenDishResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['id', 'name', 'servesPeople', 'isActive'],
  );
  final val = KitchenDishResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    servesPeople: $checkedConvert('servesPeople', (v) => v as num),
    isActive: $checkedConvert('isActive', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$KitchenDishResponseDtoToJson(
  KitchenDishResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name.toJson(),
  'servesPeople': instance.servesPeople,
  'isActive': instance.isActive,
};
