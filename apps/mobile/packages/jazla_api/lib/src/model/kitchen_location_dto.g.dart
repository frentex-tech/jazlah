// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_location_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenLocationDto _$KitchenLocationDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('KitchenLocationDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['lat', 'lng']);
      final val = KitchenLocationDto(
        lat: $checkedConvert('lat', (v) => v as num),
        lng: $checkedConvert('lng', (v) => v as num),
      );
      return val;
    });

Map<String, dynamic> _$KitchenLocationDtoToJson(KitchenLocationDto instance) =>
    <String, dynamic>{'lat': instance.lat, 'lng': instance.lng};
