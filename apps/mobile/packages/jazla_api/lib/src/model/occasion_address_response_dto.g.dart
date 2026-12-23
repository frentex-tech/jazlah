// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_address_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionAddressResponseDto _$OccasionAddressResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionAddressResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'savedAddressId',
      'label',
      'city',
      'district',
      'text',
      'latitude',
      'longitude',
    ],
  );
  final val = OccasionAddressResponseDto(
    savedAddressId: $checkedConvert('savedAddressId', (v) => v as String?),
    label: $checkedConvert('label', (v) => v as String),
    city: $checkedConvert('city', (v) => v as String?),
    district: $checkedConvert('district', (v) => v as String?),
    text: $checkedConvert('text', (v) => v as String),
    latitude: $checkedConvert('latitude', (v) => v as num),
    longitude: $checkedConvert('longitude', (v) => v as num),
  );
  return val;
});

Map<String, dynamic> _$OccasionAddressResponseDtoToJson(
  OccasionAddressResponseDto instance,
) => <String, dynamic>{
  'savedAddressId': instance.savedAddressId,
  'label': instance.label,
  'city': instance.city,
  'district': instance.district,
  'text': instance.text,
  'latitude': instance.latitude,
  'longitude': instance.longitude,
};
