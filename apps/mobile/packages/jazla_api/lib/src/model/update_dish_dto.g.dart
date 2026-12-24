// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_dish_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateDishDto _$UpdateDishDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdateDishDto', json, ($checkedConvert) {
      final val = UpdateDishDto(
        name: $checkedConvert(
          'name',
          (v) => v == null
              ? null
              : DishNameDto.fromJson(v as Map<String, dynamic>),
        ),
        servesPeople: $checkedConvert('servesPeople', (v) => v as num?),
        costHalalas: $checkedConvert('costHalalas', (v) => v as num?),
        isActive: $checkedConvert('isActive', (v) => v as bool?),
      );
      return val;
    });

Map<String, dynamic> _$UpdateDishDtoToJson(UpdateDishDto instance) =>
    <String, dynamic>{
      'name': ?instance.name?.toJson(),
      'servesPeople': ?instance.servesPeople,
      'costHalalas': ?instance.costHalalas,
      'isActive': ?instance.isActive,
    };
