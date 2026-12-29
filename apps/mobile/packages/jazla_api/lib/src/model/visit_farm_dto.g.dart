// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_farm_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitFarmDto _$VisitFarmDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('VisitFarmDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['latitude', 'longitude', 'address'],
      );
      final val = VisitFarmDto(
        latitude: $checkedConvert('latitude', (v) => v as num),
        longitude: $checkedConvert('longitude', (v) => v as num),
        address: $checkedConvert('address', (v) => v as String?),
        instructions: $checkedConvert(
          'instructions',
          (v) => v == null
              ? null
              : VisitFarmInstructionsDto.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$VisitFarmDtoToJson(VisitFarmDto instance) =>
    <String, dynamic>{
      'latitude': instance.latitude,
      'longitude': instance.longitude,
      'address': instance.address,
      'instructions': ?instance.instructions?.toJson(),
    };
