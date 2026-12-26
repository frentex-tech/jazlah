// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_feed_settings_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateFeedSettingsDto _$UpdateFeedSettingsDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UpdateFeedSettingsDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'listingDays',
      'expiringSoonHours',
      'buyRequestDays',
      'maxActiveListings',
    ],
  );
  final val = UpdateFeedSettingsDto(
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

Map<String, dynamic> _$UpdateFeedSettingsDtoToJson(
  UpdateFeedSettingsDto instance,
) => <String, dynamic>{
  'listingDays': instance.listingDays,
  'expiringSoonHours': instance.expiringSoonHours,
  'buyRequestDays': instance.buyRequestDays,
  'maxActiveListings': instance.maxActiveListings,
};
