// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_location_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedLocationResponseDto _$FeedLocationResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedLocationResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['latitude', 'longitude']);
  final val = FeedLocationResponseDto(
    latitude: $checkedConvert('latitude', (v) => v as num),
    longitude: $checkedConvert('longitude', (v) => v as num),
  );
  return val;
});

Map<String, dynamic> _$FeedLocationResponseDtoToJson(
  FeedLocationResponseDto instance,
) => <String, dynamic>{
  'latitude': instance.latitude,
  'longitude': instance.longitude,
};
