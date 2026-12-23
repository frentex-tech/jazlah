// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_dish_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateDishDto _$CreateDishDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateDishDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['name', 'servesPeople', 'costHalalas'],
      );
      final val = CreateDishDto(
        name: $checkedConvert(
          'name',
          (v) => DishNameDto.fromJson(v as Map<String, dynamic>),
        ),
        servesPeople: $checkedConvert('servesPeople', (v) => v as num),
        costHalalas: $checkedConvert('costHalalas', (v) => v as num),
        isActive: $checkedConvert('isActive', (v) => v as bool? ?? true),
      );
      return val;
    });

Map<String, dynamic> _$CreateDishDtoToJson(CreateDishDto instance) =>
    <String, dynamic>{
      'name': instance.name.toJson(),
      'servesPeople': instance.servesPeople,
      'costHalalas': instance.costHalalas,
      'isActive': ?instance.isActive,
    };
