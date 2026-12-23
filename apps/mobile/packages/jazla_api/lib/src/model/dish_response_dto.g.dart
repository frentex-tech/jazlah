// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dish_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DishResponseDto _$DishResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DishResponseDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'name',
          'servesPeople',
          'costHalalas',
          'isActive',
          'kitchensCount',
          'createdAt',
        ],
      );
      final val = DishResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        name: $checkedConvert(
          'name',
          (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
        ),
        servesPeople: $checkedConvert('servesPeople', (v) => v as num),
        costHalalas: $checkedConvert('costHalalas', (v) => v as num),
        isActive: $checkedConvert('isActive', (v) => v as bool),
        kitchensCount: $checkedConvert('kitchensCount', (v) => v as num),
        createdAt: $checkedConvert(
          'createdAt',
          (v) => DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$DishResponseDtoToJson(DishResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name.toJson(),
      'servesPeople': instance.servesPeople,
      'costHalalas': instance.costHalalas,
      'isActive': instance.isActive,
      'kitchensCount': instance.kitchensCount,
      'createdAt': instance.createdAt.toIso8601String(),
    };
