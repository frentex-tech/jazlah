// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_farm_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitFarmResponseDto _$VisitFarmResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitFarmResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'latitude',
      'longitude',
      'address',
      'instructions',
      'phone',
      'directionsUrl',
    ],
  );
  final val = VisitFarmResponseDto(
    latitude: $checkedConvert('latitude', (v) => v as num),
    longitude: $checkedConvert('longitude', (v) => v as num),
    address: $checkedConvert('address', (v) => v as String?),
    instructions: $checkedConvert(
      'instructions',
      (v) => v == null
          ? null
          : OptionalLocalizedTextResponseDto.fromJson(
              v as Map<String, dynamic>,
            ),
    ),
    phone: $checkedConvert('phone', (v) => v as String?),
    directionsUrl: $checkedConvert('directionsUrl', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$VisitFarmResponseDtoToJson(
  VisitFarmResponseDto instance,
) => <String, dynamic>{
  'latitude': instance.latitude,
  'longitude': instance.longitude,
  'address': instance.address,
  'instructions': instance.instructions?.toJson(),
  'phone': instance.phone,
  'directionsUrl': instance.directionsUrl,
};
