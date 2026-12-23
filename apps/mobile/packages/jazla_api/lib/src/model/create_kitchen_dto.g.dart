// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_kitchen_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateKitchenDto _$CreateKitchenDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateKitchenDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'name',
          'city',
          'address',
          'location',
          'zoneIds',
          'dishIds',
          'dailyCapacity',
        ],
      );
      final val = CreateKitchenDto(
        name: $checkedConvert(
          'name',
          (v) => KitchenNameDto.fromJson(v as Map<String, dynamic>),
        ),
        city: $checkedConvert('city', (v) => v as String),
        address: $checkedConvert('address', (v) => v as String),
        location: $checkedConvert(
          'location',
          (v) => KitchenLocationDto.fromJson(v as Map<String, dynamic>),
        ),
        phone: $checkedConvert('phone', (v) => v as String?),
        zoneIds: $checkedConvert(
          'zoneIds',
          (v) => (v as List<dynamic>).map((e) => e as String).toList(),
        ),
        dishIds: $checkedConvert(
          'dishIds',
          (v) => (v as List<dynamic>).map((e) => e as String).toList(),
        ),
        dailyCapacity: $checkedConvert('dailyCapacity', (v) => v as num),
        status: $checkedConvert(
          'status',
          (v) =>
              $enumDecodeNullable(
                _$KitchenStatusEnumMap,
                v,
                unknownValue: KitchenStatus.unknownDefaultOpenApi,
              ) ??
              KitchenStatus.active,
        ),
      );
      return val;
    });

Map<String, dynamic> _$CreateKitchenDtoToJson(CreateKitchenDto instance) =>
    <String, dynamic>{
      'name': instance.name.toJson(),
      'city': instance.city,
      'address': instance.address,
      'location': instance.location.toJson(),
      'phone': ?instance.phone,
      'zoneIds': instance.zoneIds,
      'dishIds': instance.dishIds,
      'dailyCapacity': instance.dailyCapacity,
      'status': ?_$KitchenStatusEnumMap[instance.status],
    };

const _$KitchenStatusEnumMap = {
  KitchenStatus.active: 'active',
  KitchenStatus.paused: 'paused',
  KitchenStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
