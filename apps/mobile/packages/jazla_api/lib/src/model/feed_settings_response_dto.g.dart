// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_settings_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedSettingsResponseDto _$FeedSettingsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedSettingsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'listingDays',
      'expiringSoonHours',
      'buyRequestDays',
      'maxActiveListings',
    ],
  );
  final val = FeedSettingsResponseDto(
    listingDays: $checkedConvert('listingDays', (v) => (v as num).toInt()),
    expiringSoonHours: $checkedConvert(
      'expiringSoonHours',
      (v) => (v as num).toInt(),
    ),
    buyRequestDays: $checkedConvert(
      'buyRequestDays',
      (v) => (v as num).toInt(),
    ),
    maxActiveListings: $checkedConvert(
      'maxActiveListings',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$FeedSettingsResponseDtoToJson(
  FeedSettingsResponseDto instance,
) => <String, dynamic>{
  'listingDays': instance.listingDays,
  'expiringSoonHours': instance.expiringSoonHours,
  'buyRequestDays': instance.buyRequestDays,
  'maxActiveListings': instance.maxActiveListings,
};
