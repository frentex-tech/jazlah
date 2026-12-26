// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_location_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedLocationDto _$FeedLocationDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('FeedLocationDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['latitude', 'longitude']);
      final val = FeedLocationDto(
        latitude: $checkedConvert('latitude', (v) => v as num),
        longitude: $checkedConvert('longitude', (v) => v as num),
      );
      return val;
    });

Map<String, dynamic> _$FeedLocationDtoToJson(FeedLocationDto instance) =>
    <String, dynamic>{
      'latitude': instance.latitude,
      'longitude': instance.longitude,
    };
