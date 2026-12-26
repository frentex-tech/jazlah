// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_listing_counts_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedListingCountsResponseDto _$AdminFeedListingCountsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedListingCountsResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(
    json,
    requiredKeys: const [
      'reported',
      'published',
      'removedOrBanned',
      'active',
      'paused',
      'expired',
      'removed',
    ],
  );
  final val = AdminFeedListingCountsResponseDto(
    reported: $checkedConvert('reported', (v) => (v as num).toInt()),
    published: $checkedConvert('published', (v) => (v as num).toInt()),
    removedOrBanned: $checkedConvert(
      'removedOrBanned',
      (v) => (v as num).toInt(),
    ),
    active: $checkedConvert('active', (v) => (v as num).toInt()),
    paused: $checkedConvert('paused', (v) => (v as num).toInt()),
    expired: $checkedConvert('expired', (v) => (v as num).toInt()),
    removed: $checkedConvert('removed', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$AdminFeedListingCountsResponseDtoToJson(
  AdminFeedListingCountsResponseDto instance,
) => <String, dynamic>{
  'reported': instance.reported,
  'published': instance.published,
  'removedOrBanned': instance.removedOrBanned,
  'active': instance.active,
  'paused': instance.paused,
  'expired': instance.expired,
  'removed': instance.removed,
};
