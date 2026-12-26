// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_cities_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedCitiesResponseDto _$FeedCitiesResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedCitiesResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['cities']);
  final val = FeedCitiesResponseDto(
    cities: $checkedConvert(
      'cities',
      (v) => (v as List<dynamic>).map((e) => e as String).toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$FeedCitiesResponseDtoToJson(
  FeedCitiesResponseDto instance,
) => <String, dynamic>{'cities': instance.cities};
