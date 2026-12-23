// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_pickup_point_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionPickupPointResponseDto _$OccasionPickupPointResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionPickupPointResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['name', 'address', 'latitude', 'longitude'],
  );
  final val = OccasionPickupPointResponseDto(
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    address: $checkedConvert(
      'address',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    latitude: $checkedConvert('latitude', (v) => v as num?),
    longitude: $checkedConvert('longitude', (v) => v as num?),
  );
  return val;
});

Map<String, dynamic> _$OccasionPickupPointResponseDtoToJson(
  OccasionPickupPointResponseDto instance,
) => <String, dynamic>{
  'name': instance.name.toJson(),
  'address': instance.address?.toJson(),
  'latitude': instance.latitude,
  'longitude': instance.longitude,
};
