// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenResponseDto _$KitchenResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'name',
      'city',
      'address',
      'location',
      'phone',
      'zones',
      'dishes',
      'dailyCapacity',
      'todayLoad',
      'isFullToday',
      'status',
      'supervisor',
      'usersCount',
      'createdAt',
      'updatedAt',
    ],
  );
  final val = KitchenResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    city: $checkedConvert('city', (v) => v as String),
    address: $checkedConvert('address', (v) => v as String),
    location: $checkedConvert(
      'location',
      (v) => KitchenLocationDto.fromJson(v as Map<String, dynamic>),
    ),
    phone: $checkedConvert('phone', (v) => v as String?),
    zones: $checkedConvert(
      'zones',
      (v) => (v as List<dynamic>)
          .map(
            (e) => KitchenZoneResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    dishes: $checkedConvert(
      'dishes',
      (v) => (v as List<dynamic>)
          .map(
            (e) => KitchenDishResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    dailyCapacity: $checkedConvert('dailyCapacity', (v) => v as num),
    todayLoad: $checkedConvert('todayLoad', (v) => v as num),
    isFullToday: $checkedConvert('isFullToday', (v) => v as bool),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$KitchenStatusEnumMap,
        v,
        unknownValue: KitchenStatus.unknownDefaultOpenApi,
      ),
    ),
    supervisor: $checkedConvert(
      'supervisor',
      (v) => v == null
          ? null
          : KitchenSupervisorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    usersCount: $checkedConvert('usersCount', (v) => v as num),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    updatedAt: $checkedConvert('updatedAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$KitchenResponseDtoToJson(KitchenResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name.toJson(),
      'city': instance.city,
      'address': instance.address,
      'location': instance.location.toJson(),
      'phone': instance.phone,
      'zones': instance.zones.map((e) => e.toJson()).toList(),
      'dishes': instance.dishes.map((e) => e.toJson()).toList(),
      'dailyCapacity': instance.dailyCapacity,
      'todayLoad': instance.todayLoad,
      'isFullToday': instance.isFullToday,
      'status': _$KitchenStatusEnumMap[instance.status]!,
      'supervisor': instance.supervisor?.toJson(),
      'usersCount': instance.usersCount,
      'createdAt': instance.createdAt.toIso8601String(),
      'updatedAt': instance.updatedAt.toIso8601String(),
    };

const _$KitchenStatusEnumMap = {
  KitchenStatus.active: 'active',
  KitchenStatus.paused: 'paused',
  KitchenStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
